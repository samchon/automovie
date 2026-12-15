import type { IAutoMoviePhysicalShape } from "@automovie/interface";

import type { AutoMovieCorePhysics } from "../../physics/dynamics/AutoMovieCorePhysics";
import { prepareShapeContact } from "../physical-pair-contact/prepareShapeContact";

/**
 * Prepare fixed geometry once and keep any refusal at the first candidate
 * that reaches the pair's narrow phase.
 */
export function prepareDetectXpbdContactsContact(
  shape: IAutoMoviePhysicalShape,
): () => ReturnType<typeof AutoMovieCorePhysics.prepareShapeContact> {
  try {
    const prepared = prepareShapeContact(shape);
    return () => prepared;
  } catch (error) {
    return () => {
      throw error;
    };
  }
}
