import type { IHumanFaceGloss } from "./IHumanFaceGloss";

/**
 * Measured gloss of the regions of the face: the strength of the skin's
 * reflection over that of a smooth-celled dielectric, and the width of its
 * microfacets, the square of the perceptual roughness.
 *
 * `body` was not measured. ESTIMATE: it reflects as weakly as the lower cheek,
 * the driest region, and is as rough as the cheek.
 *
 * @reference Weyrich et al. 2006, "Analysis of Human Faces using a
 *   Measurement-Based Skin Reflectance Model", ACM Transactions on Graphics
 *   25(3), figure 15, means over 149 people, read off the figure to 0.002. Its
 *   formula 12 lacks the usual 1/4, so its scale is four times as strong here;
 *   doi:10.1145/1179352.1141987
 */
export const HUMAN_FACE_GLOSS: Readonly<
  Record<"body" | "cheek" | "chin" | "forehead" | "jaw" | "lid" | "nose" | "upperLip", IHumanFaceGloss>
> = {
  body: { strength: 4 * 0.203, width: 0.274 },
  cheek: { strength: 4 * 0.234, width: 0.274 },
  chin: { strength: 4 * 0.228, width: 0.286 },
  forehead: { strength: 4 * 0.271, width: 0.270 },
  jaw: { strength: 4 * 0.203, width: 0.281 },
  lid: { strength: 4 * 0.291, width: 0.263 },
  nose: { strength: 4 * 0.304, width: 0.234 },
  upperLip: { strength: 4 * 0.247, width: 0.304 },
};
