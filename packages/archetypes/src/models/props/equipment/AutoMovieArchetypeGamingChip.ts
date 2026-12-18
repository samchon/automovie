import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import type { TabletopStackContact } from "../../../internal/handheld-accessories/TabletopStackContact";
import { createGamingChipArchetype } from "../../../internal/handheld-accessories/createGamingChipArchetype";

/** Constructs a flat plastic gaming chip with centered stacking sockets. */
export namespace AutoMovieArchetypeGamingChip {
  /**
   * Build one plastic chip lying flat in the XZ plane.
   *
   * The disc is 0.039 metres across and 0.0033 metres thick. Its diameter sets
   * the upper precision pinch aperture.
   *
   * @param params Optional scene ID, defaulting to `gamingChip`.
   * @returns The disc with centered `base` and `top` sockets and an upper grip.
   */
  export function create(
    params: AutoMovieArchetypeGamingChip.IParams | undefined = undefined,
  ): AutoMovieArchetype<
    AutoMovieArchetypeGamingChip.Affordance,
    AutoMovieArchetypeGamingChip.Dimension
  > {
    return createGamingChipArchetype(params);
  }

  /**
   * The affordance ids. The chip lies flat on its underside at the origin:
   *
   * - `grip`: the centre of the upper face, a handle the fingertips pinch in a
   *   precision grip across the chip's diameter, its `+Y` up; any turn about it
   *   is the same grasp.
   * - `base`: the underside's centre at the origin, an unrotated socket set down
   *   on a table or on another chip's `top`.
   * - `top`: the upper face's centre, one thickness up, an unrotated socket
   *   another chip stacks on.
   */
  export type Affordance = TabletopStackContact;

  /** Disc diameter and thickness in metres, and whole mass in kilograms. */
  export type Dimension = "diameter" | "thickness" | "mass";

  /** Optional scene ID for the fixed-size chip. */
  export interface IParams {
    /** Scene object ID, defaulting to `gamingChip`. */
    id?: string;
  }

  /** The fixed chip cross-section and mass. */
  export interface IChip {
    /** Estimated disc diameter, 0.039 metres. */
    diameter: number;

    /** Estimated disc height, 0.0033 metres. */
    thickness: number;

    /** Recorded whole-chip mass, 0.01 kilograms. */
    mass: number;
  }
}
