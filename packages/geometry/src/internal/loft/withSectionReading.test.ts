import type { IAutoMovieGeometryError, IAutoMovieResult } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { refuseGeometry } from "../geometry-result/refuseGeometry";
import { withSectionReading } from "./withSectionReading";

test("hands an admitted value to the next stage", () => {
  assert.deepEqual(
    withSectionReading({ success: true, value: 3 }, (value: number) => ({ success: true, value: 2 * value })),
    { success: true, value: 6 },
  );
});

test("returns a refusal of either stage", () => {
  const refused: IAutoMovieResult<number, IAutoMovieGeometryError, null> = refuseGeometry("surface", "No section stands here.");
  assert.equal(withSectionReading(refused, () => assert.fail("A refused value is not read.")), refused);
  assert.equal(withSectionReading({ success: true, value: 3 }, () => refused), refused);
});
