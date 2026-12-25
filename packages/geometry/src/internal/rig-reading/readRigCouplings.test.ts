import type { IAutoMovieRig, IAutoMovieRigCoupling, IAutoMovieRigFreedom } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { openReport } from "./openReport";
import { readRigLaws } from "./readRigLaws";

const FRAME = { position: { x: 0, y: 1, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };
const [X, Y, Z] = [{ x: 1, y: 0, z: 0 }, { x: 0, y: 1, z: 0 }, { x: 0, y: 0, z: 1 }];
const between = (least: number, most: number): Pick<IAutoMovieRigFreedom, "range" | "rest"> => ({ range: { least, most }, rest: least <= 0 && most >= 0 ? 0 : least });

/** A wheel, a slide of 0.2 m, a flap and a ball beside each other, with a lever that engages them. */
const rigOf = (...couplings: readonly IAutoMovieRigCoupling[]): IAutoMovieRig => ({
  type: "rig", id: "engine", location: { file: "engine.ts", line: 1, column: 1 }, couplings,
  links: ["ground", "wheel", "slide", "flap", "ball"].map((id) => ({ id, mass: null, solids: [] })),
  joints: [
    { id: "wheel", parent: "ground", child: "wheel", frame: FRAME, motion: { type: "axes", axes: [{ id: "turn", motion: "turn", direction: X, range: null, rest: 0 }] } },
    { id: "slide", parent: "ground", child: "slide", frame: FRAME, motion: { type: "axes", axes: [{ id: "way", motion: "slide", direction: Y, ...between(-0.2, 0) }] } },
    { id: "flap", parent: "ground", child: "flap", frame: FRAME, motion: { type: "axes", axes: [{ id: "open", motion: "turn", direction: X, ...between(0, 90) }] } },
    { id: "ball", parent: "ground", child: "ball", frame: FRAME, motion: { type: "ball", axis: Y, side: Z, x: between(-60, 60), y: between(-60, 60), twist: between(-30, 30) } },
  ],
  channels: [{ id: "lever", unit: "share", ...between(0, 1) }],
});
const faults = (...couplings: readonly IAutoMovieRigCoupling[]): readonly unknown[] => {
  const report = openReport();
  const { couplings: read } = readRigLaws(rigOf(...couplings), report);
  assert.equal(read.length, couplings.length);
  return report.errors.map(({ kind, reason }) => [kind, reason]);
};

const engaged = { while: [{ coordinate: { of: "lever" }, range: { least: 0.5, most: 1 } }] } as const;
const rod: IAutoMovieRigCoupling = { type: "rod", id: "rod", leader: { of: "wheel" }, follower: { of: "slide" }, crank: 0.05, rod: 0.16 };
const swing: IAutoMovieRigCoupling = { type: "swing", id: "swing", ball: "ball", from: Y, follower: { of: "flap" }, rows: [{ angle: 0, follower: 0 }, { angle: 30, follower: 0 }, { angle: 90, follower: 40 }] };
const table = (low: number, high: number): Extract<IAutoMovieRigCoupling, { type: "table" }> => (
  { type: "table", id: "table", leader: { of: "wheel" }, follower: { of: "flap" }, rows: [{ leader: 0, follower: low }, { leader: 180, follower: high }, { leader: 360, follower: low }], repeats: true });

test("a law is read alike whether it always binds, for a while or one way", (): void => {
  for (const law of [rod, swing, table(0, 40)]) {
    assert.deepEqual(faults(law), []);
    assert.deepEqual(faults({ ...law, ...engaged }), []);
  }
  for (const law of [rod, table(0, 40)])
    for (const toward of ["greater", "smaller"] as const)
      assert.deepEqual(faults({ ...law, oneWay: { toward } } as IAutoMovieRigCoupling), []);
});

test("a law beyond its follower is refused, also while it binds for a while alone", (): void => {
  const beyond = [["conflict", "No value of the coupling can be taken."]];
  for (const law of [table(100, 120), table(-40, -20)]) {
    assert.deepEqual(faults(law), beyond);
    assert.deepEqual(faults({ ...law, ...engaged }), beyond);
  }
});

test("a follower that may run ahead of its law meets one that lies behind its range", (): void => {
  const ways = (law: ReturnType<typeof table>): readonly number[] =>
    (["greater", "smaller"] as const).map((toward) => faults({ ...law, oneWay: { toward } }).length);
  assert.deepEqual(ways(table(-40, -20)), [0, 1]);
  assert.deepEqual(ways(table(100, 120)), [1, 0]);
});
