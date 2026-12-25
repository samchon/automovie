import type { IAutoMovieFilmCutMeasure, IAutoMovieSequenceShot } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IFindings } from "../diagnostics/IFindings";
import { judgeCut } from "./judgeCut";

/** A cut that crosses the line of a horse and a cart, doubles the horse and loses the cart's size. */
const CROSSED: Pick<IAutoMovieFilmCutMeasure, "subjects" | "pairs"> = {
  subjects: [
    { id: "horse", missing: null, size: 1, turn: 2 },
    { id: "cart", missing: "incoming", size: null, turn: null },
  ],
  pairs: [{ a: "horse", b: "cart", outgoing: { side: "right", first: "horse" }, incoming: { side: "left", first: "cart" } }],
};

function judge(...rules: readonly IAutoMovieSequenceShot.ICutRule[]): IFindings {
  return judgeCut(CROSSED, rules, ["entries", 1]);
}

test("a change that the edit does not state is a warning, and none once it is stated", (): void => {
  const { errors, warnings } = judge();
  assert.deepEqual(errors, []);
  assert.deepEqual(warnings.map(({ severity, value }) => [severity, value]), [["warning", ["horse", "cart"]]]);
  assert.match(warnings[0]!.reason, /side of the line.*order across the picture/u);
  // Either order of the two names states the same pair.
  const stated: IFindings = judge({ type: "side", between: ["cart", "horse"], changes: true }, { type: "order", between: ["horse", "cart"], changes: true });
  assert.deepEqual(stated, { errors: [], warnings: [] });
  const half: IFindings = judge({ type: "side", between: ["horse", "cart"], changes: true });
  assert.equal(half.warnings.length, 1);
  assert.doesNotMatch(half.warnings[0]!.reason, /side of the line/u);
  const [pair] = CROSSED.pairs as readonly [IAutoMovieFilmCutMeasure.IPair];
  for (const incoming of [pair.outgoing, { side: null, first: null }])
    assert.deepEqual(judgeCut({ ...CROSSED, pairs: [{ ...pair, incoming }] }, [], []), { errors: [], warnings: [] });
});

test("a statement that does not hold names the subjects and the measured value", (): void => {
  for (const [rule, reason] of [
    [{ type: "side", between: ["horse", "cart"], changes: false }, /"horse" and "cart" is "right" before and "left" after/u],
    [{ type: "order", between: ["horse", "dog"], changes: false }, /not two subjects/u],
    [{ type: "size", of: "horse", maximum: 0.5 }, /"horse" changes by 1 doublings/u],
    [{ type: "turn", of: "horse", minimum: 2.5 }, /"horse" changes by 2 radians/u],
    [{ type: "size", of: "cart" }, /camera of the incoming shot/u],
    [{ type: "turn", of: "dog" }, /no subject/u],
  ] as const) {
    const { errors } = judge(rule);
    assert.equal(errors.length, 1);
    assert.deepEqual(errors[0]!.segments, ["entries", 1, "cut", 0]);
    assert.match(errors[0]!.reason, reason);
  }
  // Both bounds are inclusive.
  assert.deepEqual(judge({ type: "size", of: "horse", minimum: 1, maximum: 1 }).errors, []);
  assert.deepEqual(judgeCut("No play.", [{ type: "size", of: "horse" }], []).errors.map(({ reason }) => reason), ["No play."]);
  assert.deepEqual(judgeCut("No play.", [], []), { errors: [], warnings: [] });
});
