import { nclose } from "@automovie/config";
import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IHumanRootVectorJet } from "./IHumanRootVectorJet";
import { prepareHumanRootVectorJet } from "./prepareHumanRootVectorJet";

/** Samples at clocks `2 pi m / N`, each coordinate behind a counting getter. */
function loop(count: number, z: number): {
  values: AutoMovieVector3Tuple[];
  stored: AutoMovieVector3Tuple[];
  reads: () => number;
} {
  let reads: number = 0;
  const stored: AutoMovieVector3Tuple[] = Array.from(
    { length: count },
    (_: unknown, m: number): AutoMovieVector3Tuple => {
      const clock: number = (2 * Math.PI * m) / count;
      return [5 + 30 * Math.cos(clock), 20 * Math.sin(clock), z * Math.cos(2 * clock)];
    },
  );
  const values: AutoMovieVector3Tuple[] = stored.map(
    (point: AutoMovieVector3Tuple): AutoMovieVector3Tuple => {
      const counted: AutoMovieVector3Tuple = [0, 0, 0];
      for (let c: number = 0; c < 3; ++c)
        Object.defineProperty(counted, c, {
          get: (): number => {
            ++reads;
            return point[c]!;
          },
        });
      return counted;
    },
  );
  return { values, stored, reads: (): number => reads };
}

const close = (
  a: readonly number[],
  b: readonly number[],
  eps: number,
): boolean => a.every((x: number, c: number): boolean => nclose(x, b[c]!, eps));

describe("prepareHumanRootVectorJet", (): void => {
  test("interpolates once and differentiates the same periodic curve at every clock", (): void => {
    const count: number = 12;
    const a: ReturnType<typeof loop> = loop(count, 4);
    const b: ReturnType<typeof loop> = loop(count, -7);
    const jetA: (clock: number) => IHumanRootVectorJet = prepareHumanRootVectorJet(a.values);
    const jetB: (clock: number) => IHumanRootVectorJet = prepareHumanRootVectorJet(b.values);
    // Each sample coordinate is read once to build its control points.
    assert.deepEqual([a.reads(), b.reads()], [3 * count, 3 * count]);

    // The periodic filter meets the samples at their clocks to rounding.
    a.stored.forEach((point: AutoMovieVector3Tuple, m: number): void => {
      const clock: number = (2 * Math.PI * m) / count;
      assert.ok(close(jetA(clock).p, point, 1e-9), `knot ${m}`);
      assert.ok(close(jetA(clock + 2 * Math.PI).p, point, 1e-9), `knot ${m} next turn`);
    });

    // First and second derivatives are those of the evaluated point, by
    // central differences away from the knots, in every axis.
    const h: number = 1e-4;
    const clocks: number[] = [0.13, 1.9, 4.4, -2.7];
    const expected: IHumanRootVectorJet[] = clocks.map(jetA);
    // Callers keep jets row by row: earlier results must keep their values.
    const copies: number[][] = clocks.map((clock: number): number[] => {
      const jet: IHumanRootVectorJet = jetA(clock);
      return [...jet.p, ...jet.first, ...jet.second];
    });
    for (const [k, clock] of clocks.entries()) {
      const jet: IHumanRootVectorJet = expected[k]!;
      const before: IHumanRootVectorJet = jetA(clock - h);
      const after: IHumanRootVectorJet = jetA(clock + h);
      for (let c: number = 0; c < 3; ++c) {
        assert.ok(nclose(jet.first[c]!, (after.p[c]! - before.p[c]!) / (2 * h), 1e-5));
        assert.ok(nclose(jet.second[c]!, (after.first[c]! - before.first[c]!) / (2 * h), 1e-5));
      }
    }

    // Repeated, reversed and interleaved reads return the same jets and read
    // no sample again.
    for (const k of [0, 1, 2, 3, 3, 2, 1, 0, 2, 0, 3, 1]) {
      const fromA: IHumanRootVectorJet = jetA(clocks[k]!);
      const fromB: IHumanRootVectorJet = jetB(clocks[k]!);
      assert.ok(close(fromA.p, expected[k]!.p, 1e-15));
      assert.ok(close(fromA.first, expected[k]!.first, 1e-15));
      assert.ok(close(fromA.second, expected[k]!.second, 1e-15));
      // Both loops share their planar samples and differ only in height.
      assert.ok(close(fromB.p.slice(0, 2), fromA.p.slice(0, 2), 1e-12));
      assert.ok(!nclose(fromB.p[2], fromA.p[2], 1e-3));
    }
    assert.deepEqual([a.reads(), b.reads()], [3 * count, 3 * count]);
    expected.forEach((jet: IHumanRootVectorJet, k: number): void => {
      assert.ok(close([...jet.p, ...jet.first, ...jet.second], copies[k]!, 0));
    });

    // Moving a sample after preparation leaves the prepared jet alone; a jet
    // prepared on the moved sample passes through it.
    a.stored[3]![1] += 6;
    const knot: number = (2 * Math.PI * 3) / count;
    const kept: IHumanRootVectorJet = jetA(knot);
    assert.equal(a.reads(), 3 * count);
    assert.ok(nclose(kept.p[1], 20 * Math.sin(knot), 1e-9));
    const moved: IHumanRootVectorJet = prepareHumanRootVectorJet(a.values)(knot);
    assert.ok(nclose(moved.p[1], 20 * Math.sin(knot) + 6, 1e-9));
  });
});
