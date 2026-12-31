import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { AutoMovieGeometryContourSlit64 } from "../../../geometry/surface/AutoMovieGeometryContourSlit64";
import { refineContourInteractions64 } from "./refineContourInteractions64";
import { exactTriangleSquareOracle } from "../../test/engine/exactTriangleSquareOracle";
import { makeRng } from "../../test/engine/makeRng";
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

/** The third turned frame enlarged three times, whose whole coefficients keep every dyadic point exact. */
const WHOLE_FRAME: ITurnedFrame = {
  turn: ([x, y, z]) => [2 * x - y + 2 * z, 2 * x + 2 * y - z, 2 * y + 2 * z - x],
  back: ([x, y, z]) => [(2 * x + 2 * y - z) / 9, (2 * y + 2 * z - x) / 9, (2 * x - y + 2 * z) / 9],
};

/**
 * Refine ring a, whose first chord runs from (0, 0) to (2, 0), against ring b, whose first
 * chord crosses it at (1, 0). Each control net belongs to the first chord of its ring.
 */
const meet = (
  frame: ITurnedFrame,
  netA: [number, number][],
  netB?: [number, number][],
  first: [number, number][] = [[0, 0], [2, 0], [1, 1]],
) => {
  const rings: [Ring, Ring] = [ring("a", first, frame), ring("b", [[1, -0.25], [1, 0.25], [0.875, -0.25]], frame)];
  const innerReads: [number, number][] = [];
  const nets = [netA, netB].map((net) => {
    if (net === undefined) return undefined;
    const count: [number, number] = [0, 0];
    innerReads.push(count);
    return new Proxy(net.map(([x, z]): AutoMovieVector3Tuple => frame.turn([x, 0, z])), {
      get(target, key, receiver) {
        if (key === "1") ++count[0];
        if (key === "2") ++count[1];
        return Reflect.get(target, key, receiver);
      },
    });
  });
  // Names of the array members that the search asks for.
  const asked: Set<string> = new Set();
  const leaves: Map<AutoMovieVector3Tuple, IAutoMovieContourLoftCurves64.ILeaf> = new Map();
  rings.forEach((each, k) => {
    const net = nets[k];
    if (net !== undefined) leaves.set(each.points[0]!, { net, start: 0, end: 1, depth: 0 });
    each.points = new Proxy(each.points, {
      get(target, key, receiver) {
        asked.add(String(key));
        return Reflect.get(target, key, receiver);
      },
    });
  });
  const out = refineContourInteractions64(rings, [0, 1], (p) => leaves.get(p), (_, { p, leaf }): void => {
    if (leaf !== undefined) leaves.set(p, leaf);
  }, 0.25);
  return { out, nets, asked, innerReads };
};
const bulge = (height: number): [number, number][] => [[0, 0], [0.5, -height], [1.5, -height], [2, 0]];
const aside = (width: number): [number, number][] => [[1, -0.25], [1 + width, -0.125], [1 + width, 0.125], [1, 0.25]];

describe("refineContourInteractions64", () => {
  test("splits first the leaf whose control lies farther from its chord, down to the last bit", () => {
    // Both frames keep every coordinate exactly.
    for (const frame of [TURNED_FRAMES[0]!, TURNED_FRAMES[1]!])
      for (const [height, width, first] of [
        [1, 0.5, "a"],
        [0.5, 1, "b"],
        [1, 1, "a"],
        [1, 1 + 2 ** -51, "b"],
        [1, 1 - 2 ** -52, "a"],
      ] as const) {
        const { diagnostics } = meet(frame, bulge(height), aside(width)).out;
        assert.match(diagnostics[0]!, /^Projected chord contact: a@0\.\.1; b@0\.\.1;/);
        assert.ok(diagnostics[1]!.startsWith(`Bernstein source leaf split: ${first};`), `${height}, ${width}: ${diagnostics[1]}`);
      }
  });

  test("agrees with the exact distances of turned leaves", () => {
    const random = makeRng(23);
    const square = (net: readonly AutoMovieVector3Tuple[]) => {
      const ends: AutoMovieVector3Tuple[] = [net[0]!, net[3]!, net[3]!];
      const [p, q] = [exactTriangleSquareOracle(net[1]!, ends), exactTriangleSquareOracle(net[2]!, ends)];
      return p.numerator * q.denominator >= q.numerator * p.denominator ? p : q;
    };
    for (const frame of TURNED_FRAMES)
      for (let round: number = 0; round < 12; ++round) {
        const { out, nets } = meet(frame, bulge(0.5 + 0.6 * random()), aside(0.5 + 0.6 * random()));
        const [a, b] = [square(nets[0]!), square(nets[1]!)];
        const first: string = a.numerator * b.denominator >= b.numerator * a.denominator ? "a" : "b";
        assert.ok(out.diagnostics[1]!.startsWith(`Bernstein source leaf split: ${first};`), `round ${round}: ${out.diagnostics[1]}`);
      }
  });

  test("measures exactly only where the bounds of two leaves overlap, and searches no ring", () => {
    for (const [width, extra] of [[0.5, 0], [1, 1]] as const) {
      const { out, asked, nets, innerReads } = meet(TURNED_FRAMES[0]!, bulge(1), aside(width));
      assert.deepEqual([out.qualified, out.refinements], [true, 1]);
      assert.match(out.diagnostics[1]!, /^Bernstein source leaf split: a;/);
      for (const search of ["indexOf", "findIndex", "find", "includes"]) assert.ok(!asked.has(search), search);
      // Both nets supply each inner control once for the enclosure. Only a supplies a split.
      // Overlapping enclosures need one further read of each control for the four exact distances.
      assert.deepEqual(innerReads, [[2 + extra, 2 + extra], [1 + extra, 1 + extra]]);
      for (const [k, net] of nets.entries()) {
        const points = net!;
        for (const i of [1, 2]) {
          const { distance } = AutoMovieGeometryContourSlit64.closest(points[i]!, points[0]!, points[3]!);
          assert.equal(distance, k === 0 ? 1 : width);
        }
        assert.ok(innerReads[k]!.every((n) => n > (k === 0 ? 2 : 1) + extra));
      }
    }
  });

  test("leaves a leaf that lies on its finite chord whole and splits one that passes an end", () => {
    const place: [number, number][] = [[1, 0], [1, 0], [2, 1], [0, 1]];
    for (const frame of [TURNED_FRAMES[0]!, WHOLE_FRAME])
      for (const [net, split, points] of [
        [[[0, 0], [0.5, 0], [1.5, 0], [2, 0]], false],
        [[[0, 0], [0, 0], [2, 0], [2, 0]], false],
        [[[0, 0], [-1, 0], [1, 0], [2, 0]], true],
        [[[0, 0], [1, 0], [3, 0], [2, 0]], true],
        // Both ends of the chord in one place.
        [[[1, 0], [1, 0], [1, 0], [1, 0]], false, place],
        [[[1, 0], [1, 1], [1, 1], [1, 0]], true, place],
      ] as [[number, number][], boolean, [number, number][]?][]) {
        const { diagnostics, refinements } = meet(frame, net, undefined, points).out;
        if (split) assert.ok(diagnostics[1]!.startsWith("Bernstein source leaf split: a;"), `${net}: ${diagnostics[1]}`);
        else {
          assert.equal(refinements, 0, `${net}`);
          assert.match(diagnostics[1]!, /^Source interaction remains unresolved in projected chords: a; b; refinement steps 0;/);
        }
      }
  });

  test("keeps the order of a ring of either winding whose closing chord is split", () => {
    for (const frame of TURNED_FRAMES)
      for (const [xz, at, winding] of [
        [[[2, 0], [1, 1], [0, 0]], 2, 1],
        [[[0, 0], [1, 1], [2, 0]], 0, -1],
      ] as [[number, number][], number, number][]) {
        const a: Ring = { ...ring("a", xz, frame), winding };
        const b: Ring = ring("b", [[0.9, -0.2], [1.1, -0.2], [1, 0.2]], frame);
        const leaves: Map<AutoMovieVector3Tuple, IAutoMovieContourLoftCurves64.ILeaf> = new Map([
          [a.points[at]!, { net: bulge(1).map(([x, z]) => frame.turn([x, 0, z])), start: 0, end: 1, depth: 0 }],
        ]);
        const out = refineContourInteractions64([a, b], [0, 1], (p) => leaves.get(p), (_, { p, leaf }): void => {
          if (leaf !== undefined) leaves.set(p, leaf);
        }, 0.25);
        assert.equal(out.qualified, true);
        assert.ok(out.refinements >= 1);
        // From the apex on, the ring runs along the whole curve, whose x only grows.
        const places: AutoMovieVector3Tuple[] = a.points.map(frame.back);
        const apex: number = places.findIndex(([, , z]) => z > 0.9);
        const along: AutoMovieVector3Tuple[] = [...places.slice(apex + 1), ...places.slice(0, apex)];
        assert.ok(along.length > 2);
        for (let k: number = 1; k < along.length; ++k)
          assert.ok(winding * (along[k]![0] - along[k - 1]![0]) > 0, `winding ${winding}, step ${k}`);
        assert.ok(along.slice(1, -1).every(([, , z]) => z < 0));
      }
  });

  test("does no work for fewer than two selected rings", () => {
    const out = refineContourInteractions64([ring("a", [[0, 0], [1, 0], [1, 1]])], [0], none, (): void => {}, 0.25);
    assert.deepEqual(out, { qualified: true, diagnostics: [], refinements: 0, chordPairs: 0, exactOrientationTests: 0 });
  });

  test("separates disjoint rings by their chord boxes alone", () => {
    // In each frame the boxes of the two rings are apart on an axis that the projection keeps.
    for (const frame of TURNED_FRAMES) {
      const a: Ring = ring("a", [[0, 0], [1, 0], [1, 1], [0, 1]], frame);
      const b: Ring = ring("b", [[5, 0], [6, 0], [6, 1], [5, 1]], frame);
      const out = refineContourInteractions64([a, b], [0, 1], none, (): void => {}, 0.25);
      assert.equal(out.qualified, true);
      assert.deepEqual(out.diagnostics, []);
      // The box of the whole other ring already leaves no pair to visit.
      assert.deepEqual([out.refinements, out.chordPairs, out.exactOrientationTests], [0, 0, 0]);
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
      // The first new knot keeps the original point; every other new knot lies on the cubic, below the chord.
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
