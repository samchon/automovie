import { nclose } from "@automovie/config";
import { AutoMovieGeometryTransform as Transform } from "@automovie/geometry";
import type { IAutoMovieRigidTransform as Frame } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IHumanAction } from "../human-action/IHumanAction";
import type { IRig } from "../performance/retainedRigs";
import { prepareAddSequence } from "./prepareAddSequence";

const origin: Frame = { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };
const rig: IRig = {
  human: true,
  parents: new Map([["hips", null], ["spine", "hips"], ["head", "spine"]]),
  sites: new Map(),
  skeleton: {
    id: "test",
    bones: [
      { bone: "hips", parent: null, rest: Transform.identity(), constraint: null },
      { bone: "spine", parent: "hips", rest: Transform.identity(), constraint: null },
      { bone: "head", parent: "spine", rest: Transform.identity(), constraint: null },
    ],
  },
};

test("prepareAddSequence merges overlapping additive pulses and checks combined clinical ROM", () => {
  const times = new Map([["a", 0], ["b", 1], ["c", 2], ["d", 3]]);
  const parts: IHumanAction.Part[] = [
    { type: "add", props: { start: "a", end: "c", rise: 0.2, fall: 0.2, angles: { head: [10, 0, 0] } } },
    { type: "add", props: { start: "b", end: "d", rise: 0.2, fall: 0.2, angles: { head: [15, 0, 0] } } },
  ];
  const merged = prepareAddSequence(parts, times, origin, [], rig);
  assert.ok(merged && merged.success);
  assert.equal(merged.value.start, 0);
  assert.equal(merged.value.end, 3);
  const peak = merged.value.read(1.5, false).joints.find((j) => j.bone === "head");
  assert.ok(peak && nclose(peak.flexion ?? 0, 25, 1e-9));

  // Non-overlapping pulses yield undefined so the caller handles them independently.
  const disjoint: IHumanAction.Part[] = [
    { type: "add", props: { start: "a", end: "b", rise: 0.2, fall: 0.2, angles: { head: [10, 0, 0] } } },
    { type: "add", props: { start: "c", end: "d", rise: 0.2, fall: 0.2, angles: { head: [10, 0, 0] } } },
  ];
  assert.equal(prepareAddSequence(disjoint, times, origin, [], rig), undefined);

  // Combined pulses exceeding head flexion ROM are refused honestly.
  const excessive: IHumanAction.Part[] = [
    { type: "add", props: { start: "a", end: "c", rise: 0.2, fall: 0.2, angles: { head: [40, 0, 0] } } },
    { type: "add", props: { start: "b", end: "d", rise: 0.2, fall: 0.2, angles: { head: [40, 0, 0] } } },
  ];
  const refused = prepareAddSequence(excessive, times, origin, [], rig);
  assert.ok(refused && !refused.success);
  assert.equal(refused.errors[0]!.kind, "range");
});
