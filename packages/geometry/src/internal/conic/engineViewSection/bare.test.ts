import assert from "node:assert/strict";
import { test } from "vitest";

import { geometryFault } from "../engineViewSectionConic/geometryFault";
import { bare } from "./bare";
import { ELLIPSE } from "./ELLIPSE";
import type { IAutoMovieViewSection } from "../../../geometry/loft/IAutoMovieViewSection";
import type { IAutoMovieQuarters } from "../../../geometry/construction/IAutoMovieQuarters";

const box: IAutoMovieViewSection.IBox = { extents: [20, 15, 20, 15] };
const shoulders: IAutoMovieQuarters<number> = [ELLIPSE, ELLIPSE, ELLIPSE, ELLIPSE];

test("leaves girth and diagonals unmeasured on an admitted source", (): void => {
  const section = bare(box, shoulders);
  assert.equal(section.girth, 0);
  assert.deepStrictEqual(section.diagonals, [0, 0, 0, 0]);
  assert.equal(geometryFault(section), null);
  assert.equal(geometryFault(bare({ extents: [20, 20, 20, 20] }, [0.55, 0.4, 0.35, 0.25])), null);
});

test("keeps the fault of a broken source", (): void => {
  assert.notEqual(geometryFault(bare(box, [1.5, ELLIPSE, ELLIPSE, ELLIPSE])), null);
});
