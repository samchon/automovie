import assert from "node:assert/strict";
import { test } from "vitest";

import { geometryFault } from "./geometryFault";
import { prepare } from "./prepare";
import type { IAutoMovieViewSection } from "../../../geometry/loft/IAutoMovieViewSection";
import type { IAutoMovieQuarters } from "../../../geometry/construction/IAutoMovieQuarters";

const E: number = Math.SQRT2 - 1;
const box: IAutoMovieViewSection.IBox = { extents: [3, 2, 3, 2] };
const shoulders: IAutoMovieQuarters<number> = [E, E, E, E];

test("admits the ellipse", (): void => {
  assert.equal(geometryFault(prepare(box, shoulders)), null);
});

test("passes a source failure through", (): void => {
  assert.equal(geometryFault({ box, conics: { quarters: [], failure: "refused" } }), "refused");
});

test("refuses a source past its box support", (): void => {
  const source = prepare(box, shoulders);
  assert.match(geometryFault({ conics: source.conics, box: { extents: [2.5, 2, 3, 2] } })!, /past a source support at angle 0/);
});
