import assert from "node:assert/strict";
import { test } from "vitest";

import { filmLensFromView } from "./filmLensFromView";

test("a view without a pupil blurs nothing, and any other keeps its stop", (): void => {
  const view = { focus: 3, settings: { aperture: 2.8, shutter: 0.02, iso: 100, circleOfConfusion: 0.03 } };
  assert.deepEqual(filmLensFromView({ ...view, pupilDiameter: 18 }), { fNumber: 2.8, focusDistance: 3 });
  assert.deepEqual(filmLensFromView(view), { fNumber: 2.8, focusDistance: 3 });
  // The disc of a lens of any length is below the smallest picture element.
  assert.ok(1 / filmLensFromView({ ...view, pupilDiameter: 0 }).fNumber < 1e-300);
});