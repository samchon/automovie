import type { IAutoMovieGarmentStretchSet } from "@automovie/interface";

/**
 * The chest and the pelvis that opaque adult sports underwear must cover before
 * a wearer is shown, and how far a fitted layer may stand off the skin.
 *
 * The bounds are conventions, independent of a garment's design lines, and not
 * anatomical estimates. The pelvis runs all round above the hip joints and
 * continues through the crotch as a strip.
 *
 * The least standoff keeps an opaque layer separable from the skin at the depth
 * precision of a delivered picture. The most bounds a fitted stretch layer.
 */
export const UNDERWEAR_COVERAGE: IAutoMovieGarmentStretchSet["coverage"] = {
  regions: [
    {
      name: "chest",
      by: ["bra"],
      parts: [
        {
          frame: { axis: "shoulders", unit: "shoulders", midline: "torso" },
          bounds: [
            { type: "above", height: { torso: 0.62 } },
            { type: "below", height: { torso: 0.8 } },
            { type: "within", width: 0.75 },
          ],
        },
      ],
    },
    {
      name: "pelvis",
      by: ["briefs", "boxerBriefs"],
      parts: [
        {
          frame: { axis: "hips", unit: "hips", midline: "hips" },
          bounds: [
            { type: "above", height: { torso: 0 } },
            { type: "below", height: { torso: 0.1 } },
          ],
        },
        {
          frame: { axis: "hips", unit: "hips", midline: "hips" },
          bounds: [
            { type: "above", height: { leg: -0.2 } },
            { type: "below", height: { torso: 0.1 } },
            { type: "within", width: 0.25 },
          ],
        },
      ],
    },
  ],
  standoff: { minimum: 0.0005, maximum: 0.005 },
};
