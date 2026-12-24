import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { refineContourInteractions64 } from "./refineContourInteractions64";
import type { ITurnedFrame } from "../../test/engine/ITurnedFrame";
import { TURNED_FRAMES } from "../../test/engine/TURNED_FRAMES";
import type {
  IAutoMovieRefineContourInteractions64Ring,
} from "../../../geometry/curve/IAutoMovieRefineContourInteractions64Ring";
import type { IAutoMovieContourLoftCurves64 } from "../../../geometry/curve/IAutoMovieContourLoftCurves64";

type Ring = IAutoMovieRefineContourInteractions64Ring;
// Rings in the plane y = 0 of a frame, given by (x, z).
const ring = (id: string, xz: [number, number][], frame: ITurnedFrame = TURNED_FRAMES[0]!): Ring => ({
  id, points: xz.map(([x, z]): AutoMovieVector3Tuple => frame.turn([x, 0, z])), winding: 1,
});
const none = (): undefined => undefined;
// The projection drops an axis on which the plane's unit normal is longest. Rounding may choose between equal ones.
const dropped = (frame: ITurnedFrame): string => {
  const size: number[] = frame.turn([0, 1, 0]).map(Math.abs);
  return `[${[0, 1, 2].filter((k) => size[k]! > Math.max(...size) - 1e-12).join("")}]`;
};

describe("refineContourInteractions64", () => {
  test("does no work for fewer than two selected rings", () => {
    const out = refineContourInteractions64([ring("a", [[0, 0], [1, 0], [1, 1]])], [0], none, (): void => {}, 0.25);
    assert.deepEqual(out, { qualified: true, diagnostics: [], refinements: 0, chordPairs: 0, exactOrientationTests: 0, elapsedMs: null });
  });

  test("separates disjoint rings by their chord boxes alone", () => {
    // In each frame the boxes of the two rings are apart on an axis that the projection keeps.
    for (const frame of TURNED_FRAMES) {
      const a: Ring = ring("a", [[0, 0], [1, 0], [1, 1], [0, 1]], frame);
      const b: Ring = ring("b", [[5, 0], [6, 0], [6, 1], [5, 1]], frame);
      const out = refineContourInteractions64([a, b], [0, 1], none, (): void => {}, 0.25, true);
      assert.equal(out.qualified, true);
      assert.deepEqual(out.diagnostics, []);
      assert.deepEqual([out.refinements, out.chordPairs, out.exactOrientationTests], [0, 16, 0]);
      assert.ok(typeof out.elapsedMs === "number" && out.elapsedMs >= 0);
    }
  });

  test("retains crossing straight chords without a source leaf as unresolved", () => {
    for (const frame of TURNED_FRAMES) {
      const a: Ring = ring("a", [[0, 0], [1, 0], [1, 1], [0, 1]], frame);
      const b: Ring = ring("b", [[0.5, 0.5], [1.5, 0.5], [1.5, 1.5], [0.5, 1.5]], frame);
      const out = refineContourInteractions64([a, b], [0, 1], none, (): void => {}, 0.25);
      assert.equal(out.qualified, false);
      assert.equal(out.refinements, 0);
      assert.equal(out.diagnostics.length, 2);
      assert.match(
        out.diagnostics[0]!,
        new RegExp(`^Projected chord contact: a@undefined\\.\\.undefined; b@undefined\\.\\.undefined; dropped axis ${dropped(frame)}$`),
      );
      assert.equal(
        out.diagnostics[1],
        "Source interaction remains unresolved in projected chords: a; b; refinement steps 0; geometry retained",
      );
    }
  });

  test("splits a bulging source leaf until its chords clear the other ring", () => {
    // Ring a's first chord runs (0, 0) to (2, 0) over a cubic bulging to z = -0.75; ring b straddles that chord.
    for (const frame of TURNED_FRAMES) {
      const a: Ring = ring("a", [[0, 0], [2, 0], [1, 1]], frame);
      const b: Ring = ring("b", [[0.9, -0.2], [1.1, -0.2], [1, 0.2]], frame);
      const net: AutoMovieVector3Tuple[] = [[0, 0, 0], [0.5, 0, -1], [1.5, 0, -1], [2, 0, 0]];
      const leaves: Map<AutoMovieVector3Tuple, IAutoMovieContourLoftCurves64.ILeaf> = new Map([
        [a.points[0]!, { net: net.map(frame.turn), start: 0, end: 1, depth: 0 }],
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
      assert.match(
        out.diagnostics[0]!,
        new RegExp(`^Projected chord contact: a@0\\.\\.1; b@undefined\\.\\.undefined; dropped axis ${dropped(frame)}$`),
      );
      assert.match(out.diagnostics[1]!, /^Bernstein source leaf split: a; interval 0\.\.1; depth 0; retained children \d+$/);
      assert.match(
        out.diagnostics.at(-1)!,
        new RegExp(`^Bernstein interaction separated projected chords: a; b; refinement steps \\d+; node counts \\d+,3; dropped axis ${dropped(frame)}$`),
      );
      // The first new knot keeps the original point; every new knot lies on the cubic, below the chord.
      assert.equal(registered[0]!.p, a.points[0]);
      assert.ok(a.points.length > 3);
      for (const knot of registered.slice(1)) {
        const t: number = knot.phase;
        const [x, y, z] = frame.back(knot.p);
        assert.ok(z < 0, `${t}`);
        // At most 30 halvings of three averages each, on coordinates up to 2, round by 90 * 2 * 2^-53 on each axis.
        const curve: AutoMovieVector3Tuple = [
          1.5 * t * (1 - t) ** 2 + 4.5 * t * t * (1 - t) + 2 * t ** 3, 0, -3 * t * (1 - t),
        ];
        assert.ok(Math.hypot(x - curve[0], y - curve[1], z - curve[2]) < 5e-14, `${t}`);
      }
    }
  });
});
