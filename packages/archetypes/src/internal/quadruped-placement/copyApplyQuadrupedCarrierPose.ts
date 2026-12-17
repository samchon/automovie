import type { IAutoMovieModelPart } from "@automovie/interface";

/*
 * Rigid carrier deltas applied to a quadruped's parts and contacts.
 */
/**
 * A part's own record for a posed model, for the caller to give its moved
 * transform. Its geometry, material and other data are shared, not copied:
 * a model's parts are read and never changed in place, and a mesh keeps the
 * very geometry its admitted convex cell was built from. Deep-copying every
 * part with `structuredClone` took about two fifths of posing a ridden
 * horse at each sample.
 * @param part The part at rest.
 * @returns A new record over the same data.
 */
export function copyApplyQuadrupedCarrierPose(
  part: IAutoMovieModelPart,
): IAutoMovieModelPart {
  return { ...part };
}
