import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import { createCribArchetype } from "../../internal/bed-geometry/createCribArchetype";
import { type AutoMovieArchetypeBed } from "./AutoMovieArchetypeBed";

/** Constructs an enclosed crib with a mattress surface and graspable side rails. */
export namespace AutoMovieArchetypeCrib {
  /**
   * Build a crib with an enclosed mattress, posts and side and end slats.
   *
   * @param params Optional ID and fixed crib dimensions within their bands. The
   *   ID defaults to `bed`.
   * @param seed Numeric seed for omitted settings. Without it an omitted
   *   setting is reported.
   * @returns The admitted model or independent authored input findings.
   */
  export function create(
    params: AutoMovieArchetypeCrib.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeCrib.Affordance,
    AutoMovieArchetypeBed.Dimension
  > {
    return createCribArchetype(params, seed);
  }

  /**
   * Interior width and length, rail top height, support-to-rail distance and
   * mattress thickness in metres, plus mass in kilograms.
   */
  export type Dimension =
    | "height"
    | "length"
    | "mass"
    | "rail"
    | "thickness"
    | "width";

  /**
   * The mattress `top`, the `leftRailGrip` and `rightRailGrip` bar centrelines on
   * opposite sides, and `frontLeftGrip`, `frontRightGrip`, `rearLeftGrip` and
   * `rearRightGrip`: hook grips under the flat lower rails of the two sides
   * near the corners, `+Y` down and `+X` along `+Z`, left `+X`, front `+Z`,
   * where two people carry the crib. The floor below them is open.
   */
  export type Affordance =
    | "frontLeftGrip"
    | "frontRightGrip"
    | "leftRailGrip"
    | "rearLeftGrip"
    | "rearRightGrip"
    | "rightRailGrip"
    | "top";

  /**
   * Optional scene ID, build and crib values in the admitted interior, frame,
   * thickness and mass bands or a specimen's.
   */
  export interface IParams extends Pick<
    AutoMovieArchetypeBed.IParams,
    | "location"
    | "id"
    | "width"
    | "length"
    | "height"
    | "rail"
    | "thickness"
    | "mass"
    | "sizes"
    | "squeeze"
  > {
    /** What it is made to, over `AutoMovieArchetypeBed.BUILD.crib`. */
    build?: Partial<AutoMovieArchetypeBed.ICribBuild>;

    /** What differs from `AutoMovieArchetypeBed.COLORS.crib`, as `#rrggbb`. */
    colors?: Readonly<Partial<AutoMovieArchetypeBed.IColors["crib"]>>;
  }
}
