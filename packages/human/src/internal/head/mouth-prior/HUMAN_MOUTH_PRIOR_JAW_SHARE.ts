import type { IHumanMouthJawShareLaw } from "./IHumanMouthJawShareLaw";

/**
 * The jaw's share of the face's skin around the mouth.
 *
 * Basis: Derived. Read on MetaHuman Ada (LOD 0, evaluated locally under
 * Epic's licence; no mesh data or samples are kept): the head's outer skin on
 * one side, 0 to 60 mm from the midline, 72 mm below to 30 mm above the
 * stomion and 40 mm or more forward, under `jawOpen` 0.6. A vertex's share is
 * its displacement projected on the jaw's rigid displacement there, the
 * jaw's motion fitted to the lower teeth (Horn's quaternion method). Places
 * are normalized by Ada's cheilion half width (21.4 mm) and
 * stomion-to-menton height (41.2 mm): across from the midline, up from her
 * contact line, the middle of the lips' rims, and down from her floor under
 * the jaw, the chord from her menton, the chin's lowest point 17.9 mm behind
 * the stomion, to her cervical point, 55.9 mm behind and 37.4 mm below the
 * stomion, read as F1's is (`AutoMovieHumanF1Landmarks.cervical`). A rim vertex, the
 * outer skin's on a face of the mouth's bag, takes the side its outer
 * neighbours lie on; a vertex within 1.5 mm of the line takes its nearest rim
 * vertex's side along the skin; Ada's upper rim lies 0.07 mm below and 1.3 mm
 * ahead of the lower at the midline, so height alone cannot tell them. 2656
 * vertices, least squares, residual 0.026 rms and 0.017 on the rims; the same
 * law leaves 0.027 and 0.026 rms at `jawOpen` 0.3 and 1 (7 and 24 degrees).
 * Under the chin, within half a half width of the midline, it leaves 0.045
 * rms, 0.08 at most, where a border by height left 0.12 rms and 0.40.
 *
 * The slit's field is Ada's: the jump across her lips is 0.87, 0.71 and 0.54
 * of its midline jump at `u` 0.49, 0.71 and 0.84, where `sqrt(1 - u^2)` gives
 * 0.87, 0.71 and 0.54, and both rims reach 0.41 to 0.46 at the commissure.
 * The border lies above her floor, 0.36 of the height over the cervical point
 * and 0.17 over the menton, and turns over 0.6: her floor keeps 0.81 to 0.84
 * to within 8 mm of the cervical point, holds 0.44 there and leaves the
 * throat 0.05 at 35 mm below it.
 *
 * Immature: one specimen, at one expression channel.
 */
export const HUMAN_MOUTH_PRIOR_JAW_SHARE: IHumanMouthJawShareLaw = {
  lower: 0.892,
  reach: 3.047,
  border: -0.357,
  lift: 0.205,
  rise: 0.022,
  turn: 0.605,
  neck: 0.508,
  upper: 0.042,
  cheek: 0.522,
};
