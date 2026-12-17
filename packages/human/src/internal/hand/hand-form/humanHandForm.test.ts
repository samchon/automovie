import type { IAutoMovieHumanHandForm } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { humanHandForm } from "./humanHandForm";

test("constructions isolate star knots, movable rings and digit laws", () => {
  const left: IAutoMovieHumanHandForm = humanHandForm();
  const right: IAutoMovieHumanHandForm = humanHandForm();
  for (const field of ["whole", "palm"] as const) {
    assert.notEqual(left[field].stations, right[field].stations);
    assert.notEqual(left[field].splines[0]!.xs, right[field].splines[0]!.xs);
  }
  const saved: number = right.palmRings[0]![0]![1];
  left.palmRings[0]![0]![1] += 1;
  const later: IAutoMovieHumanHandForm = humanHandForm();
  // Exact ownership check. No arithmetic occurs when copying a stored value.
  assert.equal(right.palmRings[0]![0]![1], saved);
  assert.equal(later.palmRings[0]![0]![1], saved);
  assert.notEqual(left.digits[0]!.line[0], right.digits[0]!.line[0]);
  assert.notEqual(left.events[0]!.splits[0]!.arcs, right.events[0]!.splits[0]!.arcs);
});
