import type { IAutoMovieFilmOptics } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { blurDiameter } from "../camera/blurDiameter";
import { filmLensFromView } from "./filmLensFromView";

type View = Parameters<typeof filmLensFromView>[0];

const LENS: Parameters<typeof blurDiameter>[0]["lens"] = { focalLength: 50 } as Parameters<typeof blurDiameter>[0]["lens"];
const VIEW: View = {
  focus: 3,
  settings: { aperture: 2.5, shutter: 0.02, iso: 100, circleOfConfusion: 0.03 },
};

/** The disc that a point at a depth draws through the lens that the picture is given, in mm. */
function disc(view: View, depth: number): number | null {
  const lens: IAutoMovieFilmOptics.ILens = filmLensFromView(view);
  return blurDiameter(
    { lens: LENS, focus: lens.focusDistance!, pupilDiameter: LENS.focalLength / lens.fNumber! },
    depth,
  );
}

test("the drawn lens blurs what the film's lens blurs", (): void => {
  // 50 mm at f/2.5 has a pupil of 20 mm. Focused at 3 m, a point at 6 m draws
  // 20 · 50 / (3000 - 50) · (1 - 3 / 6) = 0.16949 mm, and one at 2 m the same on the other side.
  for (const view of [VIEW, { ...VIEW, pupilDiameter: 20 }]) {
    assert.ok(Math.abs(disc(view, 6)! - 500 / 2_950) < 1e-15);
    assert.ok(Math.abs(disc(view, 2)! - 500 / 2_950) < 1e-15);
    assert.equal(disc(view, 3), 0);
  }
  // A stop of twice the number halves the disc.
  assert.ok(Math.abs(disc({ ...VIEW, settings: { ...VIEW.settings, aperture: 5 } }, 6)! - 250 / 2_950) < 1e-15);
});

test("a view without a pupil blurs nothing", (): void => {
  for (const depth of [0.1, 6, 1e5])
    assert.ok(disc({ ...VIEW, pupilDiameter: 0 }, depth)! < 1e-300);
});
