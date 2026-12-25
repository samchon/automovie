import type { IAutoMovieModelJointLimit } from "@automovie/interface";

import type { IQuadrupedIncludedAngles } from "./IQuadrupedIncludedAngles";

/**
 * A goniometric included angle as the turn from the bar above. It is 180 degrees
 * where the two run straight on, and positive flexion closes the limb's back.
 */
export function includedQuadrupedRange({
  side,
  flexion,
  extension,
}: Readonly<IQuadrupedIncludedAngles>): IAutoMovieModelJointLimit {
  return side === "caudal"
    ? { from: "above", least: 180 - extension, most: 180 - flexion }
    : { from: "above", least: flexion - 180, most: extension - 180 };
}
