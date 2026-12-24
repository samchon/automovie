import type {
  AutoMovieModelJointKind,
  IAutoMovieAffordance,
  IAutoMovieModelPart,
} from "@automovie/interface";

import { ARTICULATION_KINDS } from "../internal/affordance-admission/ARTICULATION_KINDS";
import { surfaceCarrier as surfaceCarrierImplementation } from "../internal/affordance-admission/surfaceCarrier";

/**
 * The kinds of joints, and the part that carries an articulated surface.
 *
 * The travel of a coupled joint is a question to the reader of a compiled model: its
 * `state` takes the joints that somebody moves and gives those of all.
 */
export namespace AutoMovieGeometryAffordanceArticulation {
  /**
   * The kinds whose travel moves parts and carried affordances.
   *
   * @returns A fresh list of the kinds.
   */
  export function kinds(): AutoMovieModelJointKind[] {
    return [...ARTICULATION_KINDS];
  }

  /**
   * Find the rigid model part that carries an articulated surface.
   *
   * The surface must name an articulation in its own model. Use its
   * `materialPart` when provided, otherwise use the articulation's sole driven
   * part. The selected part must be undeformed and driven by that
   * articulation.
   *
   * @param surface The model-local surface that declares `rides`.
   * @param affordances The model's affordances.
   * @param parts The model's parts with their authored local transforms.
   * @returns The single carrier, or undefined for a missing or ambiguous one.
   */
  export function surfaceCarrier(
    surface: IAutoMovieAffordance,
    affordances: readonly IAutoMovieAffordance[] | null | undefined,
    parts: readonly IAutoMovieModelPart[] | undefined,
  ): IAutoMovieModelPart | undefined {
    return surfaceCarrierImplementation(surface, affordances, parts);
  }
}
