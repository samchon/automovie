import type { IAutoMovieAffordance } from "@automovie/interface";

import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { ofEquineCareArchetype } from "../../internal/quadruped-anatomy/ofEquineCareArchetype";

/**
 * The places a handler touches when caring for an equid, read from its parts:
 * each side of the barrel to brush, the poll a headstall crosses, the head's
 * socket a halter is put on, the trunk's socket a saddle is laid on, and each
 * hoof to hold up.
 *
 * Each care point is a contact on the surface of one part, its frame's +Y the
 * outward normal and +X the direction a brush strokes along the coat (backward
 * along the barrel) or the bar's axis for a held hoof. Its part carries it.
 */
export namespace AutoMovieArchetypeEquineCare {
  /** The care points of one equid. */
  export interface IPoints {
    /** The care points at rest, model space. */
    affordances: readonly IAutoMovieAffordance[];
  }

  /**
   * Read an equid's care points.
   *
   * @param animal The equid at rest.
   * @returns Its care points.
   */
  export function of(
    animal: Pick<AutoMovieArchetype, "archetype" | "record" | "parts">,
  ): IPoints {
    return ofEquineCareArchetype(animal);
  }
}
