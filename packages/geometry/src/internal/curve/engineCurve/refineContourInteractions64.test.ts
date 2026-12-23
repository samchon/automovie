import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { refineContourInteractions64 } from "./refineContourInteractions64";
import type {
  IAutoMovieRefineContourInteractions64Ring,
} from "../../../geometry/curve/IAutoMovieRefineContourInteractions64Ring";
import type { IAutoMovieContourLoftCurves64 } from "../../../geometry/curve/IAutoMovieContourLoftCurves64";

type Ring = IAutoMovieRefineContourInteractions64Ring;
// Rings in the plane y = 0, given by (x, z).
const ring = (id: string, xz: [number, number][]): Ring => ({ id, points: xz.map(([x, z]): AutoMovieVector3Tuple => [x, 0, z]), winding: 1 });
const none = (): undefined => undefined;

describe("refineContourInteractions64", () => {
  test("does no work for fewer than two selected rings", () => {
    const out = refineContourInteractions64([ring("a", [[0, 0], [1, 0], [1, 1]])], [0], none, (): void => {}, 0.25);
    assert.deepEqual(out, { qualified: true, diagnostics: [], refinements: 0, chordPairs: 0, exactOrientationTests: 0, elapsedMs: null });
  });

  test("separates disjoint rings by their chord boxes alone", () => {
    const a: Ring = ring("a", [[0, 0], [1, 0], [1, 1], [0, 1]]);
    const b: Ring = ring("b", [[5, 0], [6, 0], [6, 1], [5, 1]]);
    const out = refineContourInteractions64([a, b], [0, 1], none, (): void => {}, 0.25, true);
    assert.equal(out.qualified, true);
    assert.deepEqual(out.diagnostics, []);
    assert.deepEqual([out.refinements, out.chordPairs, out.exactOrientationTests], [0, 16, 0]);
    assert.ok(typeof out.elapsedMs === "number" && out.elapsedMs >= 0);
  });

  test("retains crossing straight chords without a source leaf as unresolved", () => {
    const a: Ring = ring("a", [[0, 0], [1, 0], [1, 1], [0, 1]]);
    const b: Ring = ring("b", [[0.5, 0.5], [1.5, 0.5], [1.5, 1.5], [0.5, 1.5]]);
    const out = refineContourInteractions64([a, b], [0, 1], none, (): void => {}, 0.25);
    assert.equal(out.qualified, false);
    assert.equal(out.refinements, 0);
    assert.deepEqual(out.diagnostics, [
      "Projected chord contact: a@undefined..undefined; b@undefined..undefined; dropped axis 1",
      "Source interaction remains unresolved in projected chords: a; b; refinement steps 0; geometry retained",
    ]);
  });

  test("splits a bulging source leaf until its chords clear the other ring", () => {
    // Ring a's first chord runs (0, 0) to (2, 0) over a cubic bulging to z = -0.75; ring b straddles that chord.
    const a: Ring = ring("a", [[0, 0], [2, 0], [1, 1]]);
    const b: Ring = ring("b", [[0.9, -0.2], [1.1, -0.2], [1, 0.2]]);
    const leaves: Map<AutoMovieVector3Tuple, IAutoMovieContourLoftCurves64.ILeaf> = new Map([
      [a.points[0]!, { net: [[0, 0, 0], [0.5, 0, -1], [1.5, 0, -1], [2, 0, 0]], start: 0, end: 1, depth: 0 }],
    ]);
    const registered: IAutoMovieContourLoftCurves64.IKnot[] = [];
    const out = refineContourInteractions64(
      [a, b],
      [0, 1],
      (p: AutoMovieVector3Tuple) => leaves.get(p),
      (_: Ring, knot: IAutoMovieContourLoftCurves64.IKnot): void => {
        registered.push(knot);
        if (knot.leaf !== undefined) leaves.set(knot.p, knot.leaf);
      },
      0.25,
    );
    assert.equal(out.qualified, true);
    assert.ok(out.refinements >= 1);
    assert.match(out.diagnostics[0]!, /^Projected chord contact: a@0\.\.1; b@undefined\.\.undefined; dropped axis 1$/);
    assert.match(out.diagnostics[1]!, /^Bernstein source leaf split: a; interval 0\.\.1; depth 0; retained children \d+$/);
    assert.match(out.diagnostics.at(-1)!, /^Bernstein interaction separated projected chords: a; b; refinement steps \d+; node counts \d+,3; dropped axis 1$/);
    // The first new knot keeps the original point; every new knot lies on the cubic, below the chord.
    assert.equal(registered[0]!.p, a.points[0]);
    assert.ok(a.points.length > 3);
    assert.ok(registered.slice(1).every((k) => k.p[2] < 0 && k.p[1] === 0));
  });
});
