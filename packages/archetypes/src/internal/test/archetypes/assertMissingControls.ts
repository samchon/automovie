import type { IAutoMovieError } from "@automovie/interface";
import assert from "node:assert/strict";

/** Require a preparation finding at the exact index of each missing control. */
export function assertMissingControls(
  controls: readonly string[],
  errors: readonly IAutoMovieError[],
): void {
  if (controls.length === 0) return;
  const found = new Uint8Array(controls.length);
  let remaining = controls.length;
  for (const error of errors) {
    if (error.domain !== "compiler" || error.kind !== "reference" ||
        error.producer !== "model.prepare" || error.segments.at(-2) !== "controls") continue;
    const index = error.segments.at(-1);
    if (typeof index !== "number" || found[index] !== 0 || error.value !== controls[index]) continue;
    found[index] = 1;
    if (--remaining === 0) return;
  }
  const name = controls[found.indexOf(0)];
  assert.fail(`Expected missing control ${name}: ${JSON.stringify(errors)}`);
}
