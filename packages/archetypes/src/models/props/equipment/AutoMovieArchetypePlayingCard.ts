import type { IAutoMovieModelDeclaration, IAutoMovieCompilerLocation } from "@automovie/interface";
import type { TabletopStackContact } from "../../../internal/handheld-accessories/TabletopStackContact";
import { createPlayingCardArchetype } from "../../../internal/handheld-accessories/createPlayingCardArchetype";

/** Constructs a flat red playing-card proxy with centered stacking sockets. */
export namespace AutoMovieArchetypePlayingCard {
  /**
   * Build one face-down paper card in the XZ plane with its long edge along Z.
   *
   * The red slab is 0.0635 by 0.0889 metres. Its upper
   * precision pinch uses the slab thickness.
   *
   * @param params Source, scene identity and specimen inputs.
   * @returns A model declaration with handling sites.
   */
  export function create(
    params: AutoMovieArchetypePlayingCard.IParams,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypePlayingCard.Affordance,
    AutoMovieArchetypePlayingCard.Dimension
  > {
    return createPlayingCardArchetype(params);
  }

  /**
   * The affordance ids. The card lies flat on its underside at the origin:
   *
   * - `grip`: the centre of the upper face, a handle the fingertips pinch in a
   *   precision grip across the card's thickness, its `+Y` up; any turn about
   *   it is the same grasp.
   * - `base`: the underside's centre at the origin, an unrotated socket set down
   *   on a table or on another card's `top`.
   * - `top`: the upper face's centre, one thickness up, an unrotated socket
   *   another card stacks on.
   */
  export type Affordance = TabletopStackContact;

  /**
   * Width along X, length along Z and thickness along Y in metres. Mass is in
   * kilograms.
   */
  export type Dimension = "width" | "length" | "thickness" | "mass";

  /** Measurements and source for the card. */
  export interface IParams extends Pick<ICard, "mass" | "thickness"> {
    location: IAutoMovieCompilerLocation;
    /** Scene object ID, defaulting to `playingCard`. */
    id?: string;
  }

  /** Metric playing-card measurements. */
  export interface ICard {
    /** Short-side width along X, 0.0635 metres. */
    width: number;

    /** Long-side length along Z, 0.0889 metres. */
    length: number;

    /** Stock thickness in metres. */
    thickness: number;

    /** Mass in kilograms. */
    mass: number;
  }
}
