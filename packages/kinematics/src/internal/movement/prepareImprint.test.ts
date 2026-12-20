import { nclose } from "@automovie/config";
import type {
  IAutoMovieCompilerQueryContext as Context,
  IAutoMovieMotionImprint,
  IAutoMovieMotionMovementGait,
  IAutoMovieMotionMovementVehicle,
  IAutoMovieMotionOccurrence,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { prepareImprint } from "./prepareImprint";
import { prepareMovementClock } from "./prepareMovementClock";
import { strideCycle } from "./strideCycle";

const occurrence: IAutoMovieMotionOccurrence = { root: "press", path: ["press"], iterations: [] };
const model = { type: "reference", target: "supplied-model", id: "rig" } as const;
const trajectory = { start: { x: 0, z: 0, heading: 0 }, time: 2,
  cruise: 1, startSpeed: 1, endSpeed: 1, legs: [{ kind: "straight", length: 5 }] } as const;
const material: IAutoMovieMotionImprint.IMaterial = {
  compliance: 0.1, depth: 0.02, compression: 0.5, spacing: 0.05, repose: 45,
};
const press: IAutoMovieMotionImprint.IPress = { load: 2, outline: [
  { x: -0.05, y: 0, z: -0.05 }, { x: 0.05, y: 0, z: -0.05 },
  { x: 0.05, y: 0, z: 0.05 }, { x: -0.05, y: 0, z: 0.05 },
] };
const frame = {
  position: { x: 1, y: 0, z: 3 }, rotation: { x: 0, y: 0, z: 0, w: 1 },
};
const body = {
  start: 2, end: 7, instants: [], rate: () => null,
  pose: () => ({ root: frame, links: {}, travels: {} }),
};

test("takes the ordered foot's touchdown once and preserves the print after lift-off", () => {
  const source: Context.IData<IAutoMovieMotionMovementGait> = {
    type: "legged", model, ground: { type: "plane", height: 2 }, trajectory,
    table: { reference: 1, scaling: "absolute", hysteresis: 0, order: ["walk"],
      limbs: [{ effector: "a", pair: "fore", side: "left" }, { effector: "b", pair: "hind", side: "right" }],
      follow: { fore: 0, hind: 0 }, gaits: { walk: {
        rows: [{ speed: 1, stride: 1, deviation: 0, stance: 0.25 }],
        phases: { a: 0, b: 0.5 }, lift: { fore: 0.1, hind: 0.1 }, fold: { fore: 0, hind: 0 },
        bob: 0, nod: { timing: "support", range: 0 },
      } } },
  };
  const clock = prepareMovementClock(source);
  assert.ok(clock?.stride);
  let calls: number = 0;
  const result = prepareImprint(occurrence, {
    type: "imprint", source, material, contacts: [{ ...press, stance: 1 }],
  }, { bodies: [{ ...body, cycles: [strideCycle(clock.stride)], frame: (type, id, t) => {
    ++calls;
    assert.deepEqual([type, id, t], ["effector", "b", 2.5]);
    return frame;
  } }] });
  assert.ok(result.success && result.value.surface);
  const read = result.value.surface.at;
  assert.ok(nclose(read(7)(1, 3).height, 1.98, 1e-12));
  assert.ok(nclose(read(2)(1, 3).height, 2, 1e-12));
  assert.ok(nclose(read(2.5)(1, 3).height, 1.98, 1e-12));
  assert.equal(calls, 1);
});

test("places a wheel section on its road and refuses a non-rolling link", () => {
  const source: Context.IData<IAutoMovieMotionMovementVehicle> = {
    type: "vehicle", model, guide: { type: "trajectory", trajectory },
  };
  const cycles = [{ name: "axle", count: () => 0, phase: () => 0, period: () => 1, footfalls: () => [] }];
  const moved = { bodies: [{ ...body, cycles, frame: () => frame }] };
  const section = { ...press, start: 3, end: 4 };
  const result = prepareImprint(occurrence, {
    type: "imprint", source, material, contacts: [{ ...section, wheel: "axle" }],
  }, moved);
  assert.ok(result.success && result.value.surface);
  assert.ok(nclose(result.value.surface.at(6)(1, 3).height, -0.02, 1e-12));
  const bad = prepareImprint(occurrence, {
    type: "imprint", source, material, contacts: [{ ...section, wheel: "steering" }],
  }, moved);
  assert.ok(!bad.success);
  assert.equal(bad.errors[0]!.axis, "displacement.contacts.0.wheel");
});
