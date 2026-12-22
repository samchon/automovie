import type { IAutoMovieCompilerLocation, IAutoMovieModelDeclaration } from "@automovie/interface";
import { createStageJacketArchetype } from "../../../internal/stage-prop-geometry/createStageJacketArchetype";

/** Declares an open-front short-sleeve jacket of rigid panels for staging. */
export namespace AutoMovieArchetypeStageJacket {
  /**
   * An open-front short-sleeve stage jacket with two hollow sleeve passages.
   *
   * The model's origin is at the middle of the upper back. Positive Y points up
   * and positive Z faces forward. Each sleeve's opening faces up in model space
   * and fits around the wearer's upper arm. One visible zipper pull travels
   * along the placket from its lower stop toward the neck.
   *
   * @param params Measured dimensions in metres and complete mass in kilograms.
   * @param seed Optional draw identity.
   * @returns A rigid staging model with sleeve and zipper contacts.
   */
  export function create(
    params: AutoMovieArchetypeStageJacket.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeStageJacket.Affordance,
    AutoMovieArchetypeStageJacket.Dimension
  > {
    return createStageJacketArchetype(params, seed);
  }

  /**
   * The affordance ids. The jacket's origin is the middle of the upper back,
   * `+Y` up and `+Z` forward:
   *
   * - `leftSleeveOpening`, `rightSleeveOpening`: each sleeve's top opening at the
   *   shoulder line on `+X` and `-X`, an aperture `sleeveWidth` square whose
   *   `+Y` points back along `-Z`, and its +Z points down the sleeve.
   * - `leftSleeveExit`, `rightSleeveExit`: where the arm leaves each sleeve, at
   *   the sleeve's bottom `sleeveLength` below, an unrotated socket.
   * - `hold`: the front collar edge, a 7 cm handle a hand holds in a power grip
   *   round its 36 mm, its `+Y` out along `+Z`; any turn about it is the same
   *   grasp.
   * - `backCollar`: the same handle on the back panel's collar edge, its `+Y` out
   *   along `-Z`, which a dresser standing behind the wearer takes.
   * - `wear`: the origin, an unrotated socket that seats on the wearer's upper
   *   back.
   * - `zip`: the zipper pull on the front placket, a slider whose travel moves it
   *   up toward the neck by up to `zipTravel`.
   * - `lapelLeft`, `lapelRight`: the inner edge of each front panel a quarter of
   *   the way down it, pinched.
   * - `frontEdgeLeft`, `frontEdgeRight`: the same edge three quarters of the way
   *   down.
   * - `pocketLeft`, `pocketRight`: a mouth half a front panel wide at the same
   *   height, toward the side seam. The panel is solid, so a hand rests at the
   *   mouth and has no bag to enter.
   * - `shoulderSeamLeft`, `shoulderSeamRight`: the top edge of the back panel two
   *   fifths of the jacket's width from its middle, on `+X` and `-X`, pinched
   *   from behind with `+Y` out along `-Z`, so two hands hold the jacket up for
   *   its wearer.
   */
  export type Affordance =
    | "leftSleeveOpening"
    | "leftSleeveExit"
    | "rightSleeveOpening"
    | "rightSleeveExit"
    | "hold"
    | "backCollar"
    | "wear"
    | "zip"
    | "lapelLeft"
    | "lapelRight"
    | "frontEdgeLeft"
    | "frontEdgeRight"
    | "pocketLeft"
    | "pocketRight"
    | "shoulderSeamLeft"
    | "shoulderSeamRight";

  /** Torso, sleeves and zipper travel in metres, complete mass in kilograms. */
  export type Dimension =
    | "mass"
    | "width"
    | "depth"
    | "length"
    | "sleeveWidth"
    | "sleeveLength"
    | "zipTravel";

  /** Input constraints and optional scene identity. */
  export interface IParams extends Record<Dimension, number> {
    location: IAutoMovieCompilerLocation;
    /** The garment's stable scene identity. */
    id?: string;
  }
}
