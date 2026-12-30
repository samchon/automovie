import type { IAutoMovieModelDeclaration, IAutoMovieModelJointLimit } from "@automovie/interface";

import { difference } from "../authored-measures/difference";
import type { IQuadrupedIncludedAngles } from "./IQuadrupedIncludedAngles";

/**
 * A goniometric included angle as the turn from the bar above. It is 180 degrees
 * where the two run straight on, and positive flexion closes the limb's back.
 */
export function includedQuadrupedRange({
  side,
  flexion,
  extension,
}: Readonly<IQuadrupedIncludedAngles>): IAutoMovieModelDeclaration.IBind<IAutoMovieModelJointLimit, never> {
  return side === "caudal"
    ? { from: "above", least: difference(180, extension), most: difference(180, flexion) }
    : { from: "above", least: difference(flexion, 180), most: difference(extension, 180) };
}
