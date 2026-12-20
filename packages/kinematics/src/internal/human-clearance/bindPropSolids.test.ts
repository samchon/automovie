import type {
  IAutoMoviePerformanceReader as Reader,
  IAutoMoviePhysicalShape,
  IAutoMovieRigidTransform as Frame,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { preparePerformanceReader } from "../performance/preparePerformanceReader";
import type { IClearanceBody } from "./IClearanceBody";
import { bindPropSolids } from "./bindPropSolids";
import { certifyPassage } from "./certifyPassage";

function frame(x: number, y: number, z: number): Frame {
  return { position: { x, y, z }, rotation: { x: 0, y: 0, z: 0, w: 1 } };
}

const row: Reader.IAction = {
  action: "skip", performer: "a", program: "exercise", occurrence: { root: "skip", path: [], iterations: [] },
  role: null, overlay: null, entry: 0, interval: { start: 0, end: 3 }, entryBase: "standing", exitBase: "standing",
  defaults: [], variations: [], requested: undefined, events: [], decisive: null,
  instants: [{ name: "takeoff1", filmSecond: 0 }, { name: "landed3", filmSecond: 3 }],
};
const handle: IAutoMoviePhysicalShape = {
  id: "grip", kind: "sphere", material: "wood", radius: 0.125, transform: frame(1, 0, 0),
};
const cord: IAutoMoviePhysicalShape = {
  id: "loop", kind: "sphere", material: "cord", radius: 0.125, transform: frame(0, 1, 0),
};

function turn(height: number, evidence: "full" | "missing" | "partial" | "unbounded") {
  const reader: Reader = preparePerformanceReader({
    actions: [row], events: [], custody: [], cues: [], contacts: [], interactions: [], simulations: [],
  }, row.interval, ({ filmSecond }) => ({ success: true, value: {
    filmSecond, performers: [], shapes: [], effects: [], groupContacts: [], inHand: [], flights: [],
  } }));
  const sole: IClearanceBody = {
    id: "a", times: [], speed: () => 0,
    read: () => [{ points: [{ x: 2, y: 0, z: 0 }], radius: 0.125 }],
  };
  const visited: Set<number> = new Set();
  const loop: IClearanceBody = {
    // A unit radius travelling one turn per second has speed 2 pi m/s.
    id: "rope", times: [1, 2], speed: () => evidence === "unbounded" ? null : 2 * Math.PI,
    read: bindPropSolids({
      propPose(_id, { filmSecond }) {
        return { success: true, value: { root: frame(2, height, 0), links: {},
          travels: evidence === "missing" ? {} : { ropeTurn: 360 * filmSecond } } };
      },
    }, "rope", new Set(["ropeTurn"]), [handle, cord], (state) => {
      const degrees: number = state.ropeTurn![0]!;
      visited.add(degrees);
      if (evidence === "partial") return [handle];
      const angle: number = degrees * Math.PI / 180;
      return [handle, { ...cord, transform: frame(0, Math.cos(angle), Math.sin(angle)) }];
    }),
  };
  const result = certifyPassage(reader, row, 0, row.interval, 0, sole, loop);
  return { result, visited };
}

test("a driven loop crosses a placed sole even with identical clear poses at every complete turn", () => {
  const { result } = turn(1, "full");
  assert.ok(!result.success);
  const verdict = result.errors[0]!.verdict;
  assert.ok(verdict?.type === "violation");
  assert.equal(verdict.witness.filmTime, 0.5);
});

test("a raised loop clears across three revolutions and retains unwrapped travel", () => {
  const { result, visited } = turn(1.5, "full");
  assert.ok(result.success);
  for (const angle of [0, 180, 540, 900, 1080]) assert.ok(visited.has(angle));
});

test("an absent crank, missing cord or unbounded turn cannot prove separation", () => {
  for (const evidence of ["missing", "partial", "unbounded"] as const) {
    const { result } = turn(1.5, evidence);
    assert.ok(!result.success && result.errors[0]!.verdict?.type === "undecided");
  }
});
