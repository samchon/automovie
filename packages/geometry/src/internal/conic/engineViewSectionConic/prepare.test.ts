import assert from "node:assert/strict";
import { test } from "vitest";

import { prepare } from "./prepare";
import type { IAutoMovieViewSection } from "../../../geometry/loft/IAutoMovieViewSection";
import type { IAutoMovieQuarters } from "../../../geometry/construction/IAutoMovieQuarters";

const E: number = Math.SQRT2 - 1;
const box: IAutoMovieViewSection.IBox = { extents: [3, 2, 3, 2] };
const shoulders: IAutoMovieQuarters<number> = [E, E, E, E];

test("prepares vertex guides, the exact conics and a zero girth", (): void => {
  const source = prepare(box, shoulders);
  assert.equal(source.girth, 0);
  assert.equal(source.box, box);
  assert.notEqual(source.shoulders, shoulders);
  assert.deepEqual(source.shoulders, shoulders);
  assert.equal(source.conics.failure, null);
  assert.equal(source.conics.quarters.length, 4);
  source.guides.forEach((guide, g) => {
    const e: number = box.extents[g]!;
    const kappa: number = e / box.extents[(g + 1) % 4]! ** 2;
    assert.equal(guide.angle, g * (Math.PI / 2));
    assert.equal(guide.value, e);
    assert.equal(guide.slope, 0);
    assert.ok(Math.abs(guide.curvature - (e - kappa * e * e)) < 1e-13, `${g}`);
  });
});
