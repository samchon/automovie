import type {
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import { createFoldingKnifeArchetype } from "../../../internal/hand-tool-geometry/createFoldingKnifeArchetype";

/** Public operations for Auto Movie Archetype Folding Knife. */
export namespace AutoMovieArchetypeFoldingKnife {
  /**
   * A folding knife whose blade swings from inside its handle to open and locks
   * there.
   *
   * The handle runs along `+Z` from its butt at the origin to the pivot at its
   * far end, its spine up (`+Y`). The blade turns about the pivot's `+X` on the
   * `blade` hinge, from folded into the handle's slot at 0, its edge inside, to
   * open and locked at 180 degrees, pointing along `+Z`: a lock holds the blade
   * at the hinge's end, which the drive's last travel keeps. `grip` is the
   * handle, taken from below; `stud` is the thumb stud on the blade's spine
   * that opens it; `point` the blade's tip.
   *
   * @param params The optional scene id.
   * @returns The admitted knife, or findings about it.
   */
  export function create(
    params: AutoMovieArchetypeFoldingKnife.IParams,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeFoldingKnife.Affordance,
    AutoMovieArchetypeFoldingKnife.Dimension
  > {
    return createFoldingKnifeArchetype(params);
  }

  /**
   * The affordance ids. The handle runs along `+Z` from its butt at the origin
   * to the pivot near its far end, its spine up `+Y`:
   *
   * - `blade`: the blade's hinge at the pivot, 8 mm short of the handle's end,
   *   its `+Y` axis along `X`. The blade turns from folded in the handle's slot
   *   at 0 to open and locked along `+Z` at its full 180 degree travel.
   * - `grip`: the handle's underside at its middle, a handle one hand holds in a
   *   power grip across the handle's 22 mm width, taken from below with `+Y`
   *   down and `+X` along `+Z`; the grasp exists at one turn only.
   * - `stud`: the thumb stud on the blade's spine near the pivot, a button the
   *   thumb pushes to open the blade, an unrotated frame that rides `blade`.
   * - `point`: the blade's tip, an unrotated socket that rides `blade`, so it
   *   lies 3 in (76 mm) beyond the pivot once the blade is open.
   */
  export type Affordance = "blade" | "grip" | "stud" | "point";

  /** The blade's length, the handle's and the mass. */
  export type Dimension = "blade" | "handle" | "mass";

  /** Source location and optional scene id. */
  export interface IParams {
    /** Where the production declares this model. */
    readonly location: IAutoMovieCompilerLocation;

    /** The model's id, unique in a scene; `foldingKnife` when absent. */
    id?: string;
  }

  /** The knife's size, metres and kilograms. */
  export interface ISize {
    /** The blade's length from the pivot to the point, metres. */
    blade: number;

    /** The handle's length from butt to bolster along `Z`, metres. */
    handle: number;

    /** The handle's depth from spine to belly along `Y`, metres. */
    width: number;

    /** The handle's thickness along `X`, metres. */
    thickness: number;

    /** The knife's mass, kilograms. */
    mass: number;
  }
}
