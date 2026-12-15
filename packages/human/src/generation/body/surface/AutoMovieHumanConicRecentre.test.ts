import { nclose } from "@automovie/config";
import type {
  IAutoMovieHumanConicRecentre,
  IAutoMovieLoftSectionFrame,
  IAutoMovieViewAxis,
  IAutoMovieViewAxisJet,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieHumanConicRecentre } from "./AutoMovieHumanConicRecentre";

type V = [number, number, number];

const near = (a: readonly number[], b: readonly number[], eps: number): boolean =>
  a.every((x: number, k: number): boolean => nclose(x, b[k]!, eps));
const combine = (terms: readonly [number, readonly number[]][]): V =>
  [0, 1, 2].map((c: number): number => terms.reduce((s: number, [k, v]) => s + k * v[c]!, 0)) as V;

/** A turning path: its origin on a helix and its chart axes turning with it. */
function frame(s: number): IAutoMovieLoftSectionFrame {
  const [c, n] = [Math.cos(s / 50), Math.sin(s / 50)];
  return { origin: [10 * c, s, 10 * n], u: [c, 0, n], v: [-n, 0, c] };
}

/** The path's station jet in closed form. */
function jet(s: number): IAutoMovieViewAxisJet.IJet {
  const [c, n, k] = [Math.cos(s / 50), Math.sin(s / 50), 1 / 50];
  return {
    value: frame(s),
    first: { origin: [-10 * k * n, 1, 10 * k * c], u: [-k * n, 0, k * c], v: [-k * c, 0, -k * n] },
    second: { origin: [-10 * k * k * c, 0, -10 * k * k * n], u: [-k * k * c, 0, -k * k * n], v: [k * k * n, 0, -k * k * c] },
  };
}

const KNOTS: number[] = [0, 40, 100, 150];

/**
 * A conic family's origin line moved within its section planes.
 *
 * Scenarios:
 *
 * 1. The moved path stands at each knot's shift in the plane's own axes, the
 *    axes unchanged; a line linear in its knots moves the origin linearly at
 *    every station; a zero line leaves the path; a path without a jet gives
 *    none.
 * 2. Where the base gives its jet, the moved path's jet is the derivative of
 *    its own origin.
 * 3. A line without one shift per knot, and a median family moved off its
 *    median line, are refused.
 */
describe("AutoMovieHumanConicRecentre", (): void => {
  test("moves the origin within each section plane", (): void => {
    const base: IAutoMovieViewAxis.IAxis = { at: frame };
    const line: IAutoMovieHumanConicRecentre.ILine = { u: [3, -2, 5, 1], v: [0.5, 4, -1, 2] };
    const moved: IAutoMovieViewAxis.IAxis = AutoMovieHumanConicRecentre.axis(base, KNOTS, line);
    assert.equal(moved.jet, undefined);
    KNOTS.forEach((s: number, k: number): void => {
      const f: IAutoMovieLoftSectionFrame = frame(s);
      const g: IAutoMovieLoftSectionFrame = moved.at(s);
      assert.ok(near(g.origin, combine([[1, f.origin], [line.u[k]!, f.u], [line.v[k]!, f.v]]), 1e-12));
      assert.deepEqual([g.u, g.v], [f.u, f.v]);
    });
    const linear: IAutoMovieHumanConicRecentre.ILine = {
      u: KNOTS.map((s: number): number => 3 + 0.02 * s),
      v: KNOTS.map((s: number): number => -1 + 0.01 * s),
    };
    const straight: IAutoMovieViewAxis.IAxis = AutoMovieHumanConicRecentre.axis(base, KNOTS, linear);
    for (const s of [7, 55, 123.4]) {
      const f: IAutoMovieLoftSectionFrame = frame(s);
      assert.ok(near(straight.at(s).origin, combine([[1, f.origin], [3 + 0.02 * s, f.u], [-1 + 0.01 * s, f.v]]), 1e-10));
    }
    const still: IAutoMovieViewAxis.IAxis = AutoMovieHumanConicRecentre.axis(base, KNOTS, { u: [0, 0, 0, 0], v: [0, 0, 0, 0] });
    for (const s of [0, 31, 150]) assert.ok(near(still.at(s).origin, frame(s).origin, 0));
  });

  test("differentiates the moved origin by the product rule", (): void => {
    const base: IAutoMovieViewAxis.IAxis = { at: frame, jet };
    const line: IAutoMovieHumanConicRecentre.ILine = { u: [3, -2, 5, 1], v: [0.5, 4, -1, 2] };
    const moved: IAutoMovieViewAxis.IAxis = AutoMovieHumanConicRecentre.axis(base, KNOTS, line);
    const h: number = 1e-2;
    for (const s of [20, 71, 130]) {
      const read: IAutoMovieViewAxisJet.IJet = moved.jet!(s)!;
      const [m, o, p] = [moved.at(s - h).origin, moved.at(s).origin, moved.at(s + h).origin];
      assert.ok(near(read.value.origin, o, 1e-12));
      assert.ok(near(read.first.origin, combine([[1 / (2 * h), p], [-1 / (2 * h), m]]), 1e-5));
      assert.ok(near(read.second.origin, combine([[1 / (h * h), p], [-2 / (h * h), o], [1 / (h * h), m]]), 1e-4));
      assert.deepEqual(read.first.u, jet(s).first.u);
    }
  });

  test("refuses a line it cannot carry", (): void => {
    const family: IAutoMovieHumanConicRecentre.IFields = { knots: KNOTS, values: [], layout: { anchors: [], mirror: true } };
    assert.throws(
      () => AutoMovieHumanConicRecentre.shift(family, { u: [0, 0, 0], v: [0, 0, 0] }),
      /one shift per knot/u,
    );
    assert.throws(
      () => AutoMovieHumanConicRecentre.shift(family, { u: [1, 1, 1, 1], v: [0, 0.5, 0, 0] }),
      /along u only/u,
    );
  });
});
