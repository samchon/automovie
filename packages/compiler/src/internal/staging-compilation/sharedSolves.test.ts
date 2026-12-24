import type { IAutoMovieResolvedSpan } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { createDrive } from "../test/trial/createDrive";
import { withTimed } from "../test/trial/withTimed";
import type { ISolvedKnot } from "./ISolvedKnot";
import type { ISpanWork } from "./ISpanWork";
import { layBase } from "./layBase";
import { sharedSolves } from "./sharedSolves";

const knotAt = (second: number, unsteady: ISolvedKnot["unsteady"] = []): ISolvedKnot => ({ second, pose: { bodies: [] }, asked: [], parts: [], unsteady });

/** The root of one body around half a second. */
const workOf = (body: number, knots: readonly ISolvedKnot[]): ISpanWork => {
  const span: IAutoMovieResolvedSpan = {
    interval: { start: 0.25, end: 0.75 }, violated: { start: 0.5, end: 0.5 }, violations: new Int32Array(0), statements: new Int32Array(0),
    worst: 0.5, seconds: Float64Array.of(0.5), price: 1, unknowns: [{ body, root: true, coordinates: new Int32Array(0) }],
  };
  return { span, between: [], knots, corrections: [], swings: [], findings: [], halved: [], under: null };
};

describe("Spans that repeat each other", (): void => {
  test("the second one takes the answer of the first one, and none that is not firm or keeps away", (): void => {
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
      assert.equal(take(workOf(box, [knotAt(0.5, [{ statement: 0, moved: { value: 1, unit: "m" }, firm: 0.1 }])])), null);
      const gap = { a: { body: box, link: 0 }, b: { body: box, link: 0 }, statement: -1, interval: { start: 0, end: 1 }, gap: 0.01, found: 1, yields: -1 };
      assert.equal(take(workOf(box, [knotAt(0.5)]), { pieces, gaps: [gap] }), null);
      assert.equal(sharedSolves(timed, { pieces }, [workOf(box, []), workOf(box, [])], { spans: [], violations: [] })(0, []), null);
    });
  });
});
