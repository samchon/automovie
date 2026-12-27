import type { IAutoMovieGarmentCoverage } from "@automovie/interface";

type Place = readonly string[];

const HIPS: Place = ["leftUpperLeg", "rightUpperLeg"];
const SHOULDERS: Place = ["leftUpperArm", "rightUpperArm"];
const KNEES: Place = ["leftLowerLeg", "rightLowerLeg"];

/**
 * The chest and the pelvis that opaque adult sports underwear must cover before
 * a wearer is shown, and how far a fitted layer may stand off the skin.
 *
 * The bounds are conventions, independent of a garment's design lines, and not
 * anatomical estimates. The pelvis runs all round above the hip joints and
 * continues through the crotch as a strip. Each stands across the way between
 * two pairs of joints, so it leans with the trunk and grows with the wearer.
 *
 * The least standoff keeps an opaque layer separable from the skin at the depth
 * precision of a delivered picture. The most bounds a fitted stretch layer.
 */
export const UNDERWEAR_COVERAGE: IAutoMovieGarmentCoverage = {
  regions: [
    {
      name: "chest",
      by: ["bra"],
      parts: [
        {
          bounds: [
            { type: "beyond", from: HIPS, to: SHOULDERS, share: 0.62 },
            { type: "before", from: HIPS, to: SHOULDERS, share: 0.8 },
            {
              type: "before",
              from: SHOULDERS,
              to: ["leftUpperArm"],
              share: 0.75,
            },
            {
              type: "before",
              from: SHOULDERS,
              to: ["rightUpperArm"],
              share: 0.75,
            },
          ],
        },
      ],
    },
    {
      name: "pelvis",
      by: ["briefs", "boxerBriefs"],
      parts: [
        {
          bounds: [
            { type: "beyond", from: HIPS, to: SHOULDERS, share: 0 },
            { type: "before", from: HIPS, to: SHOULDERS, share: 0.1 },
          ],
        },
        {
          bounds: [
            { type: "before", from: HIPS, to: KNEES, share: 0.2 },
            { type: "before", from: HIPS, to: SHOULDERS, share: 0.1 },
            { type: "before", from: HIPS, to: ["leftUpperLeg"], share: 0.25 },
            { type: "before", from: HIPS, to: ["rightUpperLeg"], share: 0.25 },
          ],
        },
      ],
    },
  ],
  standoff: { minimum: 0.0005, maximum: 0.005 },
};
