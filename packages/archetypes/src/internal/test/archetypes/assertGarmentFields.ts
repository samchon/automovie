import type { IAutoMovieCompilerFinding } from "@automovie/interface";
import assert from "node:assert/strict";

import type { cutGarment } from "./cutGarment";

/** Check range errors in public path order, including repeated failures on one field. */
export function assertGarmentFields(
  cut: ReturnType<typeof cutGarment>,
  expected: readonly string[],
): void {
  assert.ok(!cut.success, `Accepted invalid measurements for ${expected.join(", ")}`);
  assert.deepEqual(cut.errors.map(({ path }: IAutoMovieCompilerFinding): string => path), expected);
  for (const { producer, kind, severity, reason, path } of cut.errors) {
    assert.equal(producer, "garment.cut", path);
    assert.equal(kind, "range", path);
    assert.equal(severity, "error", path);
    assert.ok(reason.length > 0, path);
  }
}
