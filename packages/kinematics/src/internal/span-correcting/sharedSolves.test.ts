import type { IAutoMovieResolvedSpan } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { layBase } from "../root-carrying/layBase";
import { createDrive } from "../test/trial/createDrive";
import { withTimed } from "../test/trial/withTimed";
import type { ISolvedKnot } from "./ISolvedKnot";
import type { ISpanWork } from "./ISpanWork";
import { sharedSolves } from "./sharedSolves";

const knotAt = (second: number): ISolvedKnot => ({ second, pose: { bodies: [] }, asked: [], parts: [] });

/** The root of one body around half a second. */
const workOf = (body: number, knots: readonly ISolvedKnot[]): ISpanWork => {
  const span: IAutoMovieResolvedSpan = {
    interval: { start: 0.25, end: 0.75 }, violated: { start: 0.5, end: 0.5 }, violations: new Int32Array(0), statements: new Int32Array(0),
    worst: 0.5, seconds: Float64Array.of(0.5), unknowns: [{ body, root: true, coordinates: new Int32Array(0) }],
  };
  return { span, between: [], knots, corrections: [], swings: [], findings: [], halved: [], under: null };
};

describe("Spans that repeat each other", (): void => {
  test("the second one takes the answer of the first one, and none that keeps away", (): void => {
    withTimed(createDrive([]), (timed) => {
      const laid = layBase(timed);
      assert.ok(laid.success);
      const { pieces } = laid.value;
      const box: number = timed.staging.bodies.findIndex(({ id }) => id === "box");
      const take = (first: ISpanWork, start: Parameters<typeof sharedSolves>[1] = { pieces }) =>
        sharedSolves(timed, start, [workOf(box, []), workOf(box, [])], { spans: [], violations: [] })(1, [first]);
      const copy = take(workOf(box, [knotAt(0.5)]));
      assert.ok(copy !== null && copy.copied === true && copy.under === null);
      assert.deepEqual(copy.knots.map(({ second }) => second), [0.5]);
      const request = { ...workOf(box, []), between: [0.625] };
      const source = { ...request, knots: [knotAt(0.5), knotAt(0.625)] };
      const unresolved = { ...request, unjoined: [0.625], knots: [knotAt(0.5)] };
      const share = (from: ISpanWork, to: ISpanWork) =>
        sharedSolves(timed, { pieces }, [request, to], { spans: [], violations: [] })(1, [from]);
      assert.deepEqual(share(source, request)?.knots.map(({ second }) => second), [0.5, 0.625]);
      assert.equal(share(unresolved, request), null);
      assert.equal(share(source, unresolved), null);
      const gap = { a: { body: box, link: 0 }, b: { body: box, link: 0 }, statement: -1, interval: { start: 0, end: 1 }, gap: 0.01, found: 1, yields: -1 };
      assert.equal(take(workOf(box, [knotAt(0.5)]), { pieces, gaps: [gap] }), null);
      const other: number = timed.staging.bodies.findIndex(({ id }) => id !== "box");
      const elsewhere = { ...gap, a: { body: other, link: 0 }, b: { body: other, link: 0 } };
      for (const one of [elsewhere, { ...gap, interval: { start: 0.8, end: 1 } }])
        assert.deepEqual(take(workOf(box, [knotAt(0.5)]), { pieces, gaps: [one] }), copy);
      assert.equal(sharedSolves(timed, { pieces }, [workOf(box, []), workOf(box, [])], { spans: [], violations: [] })(0, []), null);
    });
  });
});
