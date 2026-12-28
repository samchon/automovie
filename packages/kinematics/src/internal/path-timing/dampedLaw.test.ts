import { AutoMovieGeometryMath } from "@automovie/geometry";
import assert from "node:assert/strict";
import { describe, test, vi } from "vitest";

import { readWords } from "../test/readWords";
import { dampedLaw } from "./dampedLaw";
import { forwardPieces } from "./forwardPieces";

describe("Critically damped timing law", (): void => {
  for (const pieces of [8, 16])
    test(`writes ${pieces} damped pieces without materializing a second clock`, () => {
      const pull = 2 * Math.PI;
      const stretch = { from: 0, to: 1, start: pull, end: 0 };
      const tolerance = Math.exp(-(pieces - .5) / 4) * Math.E / pull;
      const from = vi.spyOn(Array, "from");
      try {
        const result = dampedLaw({ type: "damped", frequency: 1 }, stretch, tolerance);
        assert.ok(result.success);
        const { least, draw } = result.value;
        const exact = draw(least);
        assert.equal(exact.times.length, pieces + 1);
        const over = -AutoMovieGeometryMath.log((pull * tolerance) / Math.E);
        for (let i = 0; i <= pieces; ++i)
          assert.equal(exact.times[i], (over * i) / pieces / pull);
        assert.deepEqual(draw(least / 2), forwardPieces(stretch, least / 2));
        assert.deepEqual(draw(least * 2), {
          times: [...exact.times, least * 2],
          coefficients: [...exact.coefficients, 1, 0, 0, 0],
        });
        assert.equal(dampedLaw({ type: "damped", frequency: 1 },
          { ...stretch, end: 1 }, tolerance).success, false);
        assert.equal(from.mock.calls.filter(([source]) =>
          "length" in source && source.length === pieces + 1).length, 0);
      } finally {
        from.mockRestore();
      }
    });

  test("shares each knot exponential between position and speed and carries endpoints across pieces", (): void => {
    const stretch = { from: 0, to: 1, start: 1.5, end: 0 };
    const measure = (tolerance: number): { readonly pieces: number; readonly exps: number; readonly least: number } => {
      const { value: result, words } = readWords(() =>
        dampedLaw({ type: "damped", frequency: 1 }, stretch, tolerance));
      assert.ok(result.success);
      const drawn = result.value.draw(result.value.least);
      const pieces: number = drawn.times.length - 1;
      // Forced final rest: end of last piece reaches `to` with zero slope.
      const lastBase: number = 4 * (pieces - 1);
      const h: number = drawn.times[pieces]! - drawn.times[pieces - 1]!;
      const c0: number = drawn.coefficients[lastBase]!;
      const c1: number = drawn.coefficients[lastBase + 1]!;
      const c2: number = drawn.coefficients[lastBase + 2]!;
      const c3: number = drawn.coefficients[lastBase + 3]!;
      const endValue: number = c0 + h * (c1 + h * (c2 + h * c3));
      const endRate: number = c1 + h * (2 * c2 + 3 * h * c3);
      assert.ok(Math.abs(endValue - 1) < 1e-12);
      assert.ok(Math.abs(endRate) < 1e-12);
      // Each exponential of the law reads the words of its falling argument once. The power that
      // sizes the pieces reads positive numbers, and more often.
      const exps: number = words.filter((power): boolean => power <= 0).length;
      assert.ok(exps >= pieces - 1, `${exps} exponentials cannot give the ${pieces - 1} knots between the ends`);
      return { pieces, exps, least: result.value.least };
    };

    const coarse = measure(1e-5);
    const fine = measure(1e-5 / 16);
    assert.ok(fine.pieces > coarse.pieces * 1.5);
    // Coefficient loop uses at most `pieces - 1` exp calls (vs 4 * pieces - 2 before).
    // Separate end search takes <= 60 calls regardless of piece count.
    assert.ok(
      coarse.exps <= coarse.pieces + 60,
      `coarse exp count ${coarse.exps} exceeded bound for ${coarse.pieces} pieces`,
    );
    assert.ok(
      fine.exps <= fine.pieces + 60,
      `fine exp count ${fine.exps} exceeded bound for ${fine.pieces} pieces`,
    );
    // Doubling piece count grows exp calls by ~1x (not 4x) of the added pieces.
    const addedPieces: number = fine.pieces - coarse.pieces;
    const addedExps: number = fine.exps - coarse.exps;
    assert.ok(
      addedExps <= addedPieces + 12,
      `added ${addedExps} exp calls for ${addedPieces} added pieces`,
    );

    // Overshoot refusal is preserved.
    const refused = dampedLaw(
      { type: "damped", frequency: 1 },
      { from: 0, to: 1, start: 2 * Math.PI * 1.2, end: 0 },
      1e-4,
    );
    assert.equal(refused.success, false);
  });

  test("solves the end turn directly when bend is 0 and with tolerance-bounded Newton otherwise", (): void => {
    const pull: number = 2 * Math.PI;
    // bend === 0: start = pull * length -> over = -log(rest), zero exp calls in end search.
    const zeroBend = readWords(() =>
      dampedLaw({ type: "damped", frequency: 1 }, { from: 0, to: 1, start: pull, end: 0 }, 1e-4),
    );
    assert.ok(zeroBend.value.success);
    const zeroPieces: number = zeroBend.value.value.draw(zeroBend.value.value.least).times.length - 1;
    const zeroExps: number = zeroBend.words.filter((power): boolean => power <= 0).length;
    // Only the piece loop calls exp (zeroPieces - 1 times); bisection adds ~44 extra exp calls.
    assert.ok(
      zeroExps <= zeroPieces + 2,
      `expected <= ${zeroPieces + 2} exp calls for bend=0 (${zeroPieces} pieces), got ${zeroExps}`,
    );

    // bend > 0: convex Newton stops at pull * tolerance in <= 8 extra calls (vs ~44 for 1e-12 bisection).
    const positiveBend = readWords(() =>
      dampedLaw({ type: "damped", frequency: 1 }, { from: 0, to: 1, start: 1.5, end: 0 }, 1e-4),
    );
    assert.ok(positiveBend.value.success);
    const posPieces: number = positiveBend.value.value.draw(positiveBend.value.value.least).times.length - 1;
    const posExps: number = positiveBend.words.filter((power): boolean => power <= 0).length;
    assert.ok(
      posExps <= posPieces + 8,
      `expected <= ${posPieces + 8} exp calls for bend>0 (${posPieces} pieces), got ${posExps}`,
    );
  });
});
