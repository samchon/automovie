import type { IAutoMoviePhysicalShape } from "@automovie/interface";

import type { AutoMovieEnginePhysics } from "../../physics/AutoMovieEnginePhysics";
import { prepareShapeContact } from "../physical-pair-contact/prepareShapeContact";

/**
 * Prepare fixed geometry once and keep any refusal at the first candidate
 * that reaches the pair's narrow phase.
 */
export function prepareDetectXpbdContactsContact(
  shape: IAutoMoviePhysicalShape,
): () => ReturnType<typeof AutoMovieEnginePhysics.prepareShapeContact> {
  try {
    const prepared = prepareShapeContact(shape);
    return () => prepared;
  } catch (error) {
    return () => {
      throw error;
    };
  }
}
