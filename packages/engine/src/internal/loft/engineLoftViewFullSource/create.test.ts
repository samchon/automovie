import type { AutoMovieVector3Tuple, IAutoMovieLoftSurfaceJet, IAutoMovieLoftViewFullSource, IAutoMovieSolidSurface, IAutoMovieViewPart } from "@automovie/interface";

import { ConstructionNativeContinuation as Made } from "../../../../../../tooling/test-runner/src/support/engine/construction/ConstructionNativeContinuation";
import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { create } from "./create";

// r(y) = 3 + y + y^2 about the y axis over stations 0..1, with ellipse shoulders.
const part: IAutoMovieViewPart = Made.source("circle", 64, 40, 0);
const near = (actual: AutoMovieVector3Tuple, expected: readonly number[]): boolean =>
  actual.every((v: number, i: number): boolean => Math.abs(v - expected[i]!) <= 2e-8);
const KEYS = ["p", "s", "t", "ss", "st", "tt"] as const;

describe("create", () => {
  test("reads the original point and second-order jet of the closed circle", () => {
    const reader: IAutoMovieLoftViewFullSource.IReader = create(part);
    assert.deepEqual(reader.domain, [0, 1]);
    for (const s of [0, 0.125, 0.5, 0.9, 1])
      for (const phi of [-0.31, 0, 0.77, 3.7]) {
        const expected: IAutoMovieLoftSurfaceJet = Made.oracle(s, phi, 1);
        const jet: IAutoMovieSolidSurface.IJet = reader.jet(s, phi);
        [jet.p, jet.u, jet.v, jet.uu, jet.uv, jet.vv].forEach((vector: AutoMovieVector3Tuple, i: number): void =>
          assert.ok(near(vector, expected[KEYS[i]!]), `${KEYS[i]} at ${s}/${phi}`),
        );
        assert.ok(near(reader.point(s, phi), expected.p), `point at ${s}/${phi}`);
      }
  });

  test("keeps a prepared point reader at its own station across other reads", () => {
    const reader: IAutoMovieLoftViewFullSource.IReader = create(part);
    const held: (phi: number) => AutoMovieVector3Tuple = reader.pointAt(0.5);
    const first: AutoMovieVector3Tuple = held(0.77);
    reader.point(0.125, 3.7);
    reader.pointAt(0.9)(0.2);
    assert.deepEqual(held(0.77), first);
    assert.ok(near(first, Made.oracle(0.5, 0.77, 1).p));
    // Repeated and shuffled reads at one station give one point and jet.
    const order: number[] = [0.5, 0.125, 0.5, 0.9, 0.5];
    const points: AutoMovieVector3Tuple[] = order.map((s: number): AutoMovieVector3Tuple => reader.point(s, 1.3));
    assert.deepEqual(points[0], points[2]);
    assert.deepEqual(points[0], points[4]);
    const jets: IAutoMovieSolidSurface.IJet[] = order.map((s: number): IAutoMovieSolidSurface.IJet => reader.jet(s, 1.3));
    assert.deepEqual(jets[0], jets[2]);
    assert.deepEqual(jets[0], jets[4]);
  });

  test("refuses a query outside the source domain", () => {
    const reader: IAutoMovieLoftViewFullSource.IReader = create(part);
    for (const s of [-0.01, 1.01]) {
      assert.throws(() => reader.point(s, 0), /Full native query is outside its actual source domain\./);
      assert.throws(() => reader.jet(s, 0), /Full native query is outside its actual source domain\./);
    }
  });

  test("refuses a part without an admitted direct scalar source", () => {
    assert.throws(() => create({ ...part, stations: [1, 1] }), /Full native reader needs an admitted direct scalar source: \[\{"contract":"outline"/);
    assert.throws(() => create({ ...part, fullness: { kind: "girth", girth: part.side.positive } }), /Full native reader needs an admitted direct scalar source: \[\]/);
  });
});
