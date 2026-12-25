import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import { kindsOf } from "../../internal/authored-measures/kindsOf";
import { createPlatformBedArchetype } from "../../internal/bed-geometry/createPlatformBedArchetype";
import { type AutoMovieArchetypeBed } from "./AutoMovieArchetypeBed";

/** Constructs raised single and double beds with a headboard. */
export namespace AutoMovieArchetypePlatformBed {
  /**
   * Build a platform bed with a mattress, base and headboard at `-Z`.
   *
   * @param params Single or double kind, optional ID and fixed dimensions in
   *   its bands. The ID defaults to `bed`.
   * @param seed Numeric seed for omitted values. Without it an omitted value is
   *   reported.
   * @returns The admitted model or independent authored input findings.
   */
  export function create(
    params: AutoMovieArchetypePlatformBed.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypePlatformBed.Affordance,
    AutoMovieArchetypeBed.Dimension
  > {
    return createPlatformBedArchetype(params, seed);
  }

  /**
   * The platform's size, both with a 1.90 m mattress length:
   *
   * - `single`: a mattress 0.90 m wide.
   * - `double`: a mattress 1.35 m wide.
   */
  export type Kind = "single" | "double";

  /**
   * Mattress width, length, thickness and top height in metres, and empty bed
   * mass in kilograms. `footHeight` stands the bed on feet, its side boards this
   * many metres above the floor and at least 0.05; absent, the base stands flat
   * on the floor.
   */
  export type Dimension =
    | "footHeight"
    | "height"
    | "length"
    | "mass"
    | "thickness"
    | "width";

  /**
   * The affordance ids. The headboard stands at the `-Z` end:
   *
   * - `top`: the mattress's top at `height`, an unrotated surface frame at
   *   its centre, `width` along `X` by `length` along `Z`, where a sleeper
   *   lies.
   * - `leftSide`, `rightSide`: the mattress's long edges on `+X` and `-X`, seats
   *   facing outward where a person sits on the bed's edge. Each frame sits at
   *   the edge's middle with `+Y` up; the seat runs the `length` and reaches
   *   half the `width` in.
   * - `frontLeftGrip`, `frontRightGrip`, `rearLeftGrip`, `rearRightGrip`: with a
   *   `footHeight`, hook grips on the lower edges of the side boards near the
   *   corners, `+Y` down and `+X` along `+Z`, to carry the bed between people;
   *   left is `+X`, front `+Z`. Without one the base stands on the floor and
   *   leaves no edge a finger gets under: state a `footHeight` for a bed that is
   *   carried.
   */
  export type Affordance =
    | "frontLeftGrip"
    | "frontRightGrip"
    | "leftSide"
    | "rearLeftGrip"
    | "rearRightGrip"
    | "rightSide"
    | "top";

  /** Required bed size and optional scene ID and fixed band dimensions. */
  export interface IParams extends Pick<
    AutoMovieArchetypeBed.IParams,
    "location" | "id" | "sizes" | "squeeze" | Dimension
  > {
    /** Selects the single or double platform width and mass interval. */
    kind: Kind;

    /** What it is made to, over `AutoMovieArchetypeBed.BUILD`'s of its kind. */
    build?: Partial<AutoMovieArchetypeBed.IPlatformBuild>;

    /** What differs from `AutoMovieArchetypeBed.COLORS`'s of its kind, as `#rrggbb`. */
    colors?: Readonly<Partial<AutoMovieArchetypeBed.IColors[Kind]>>;
  }

  /** Platform size selectors admitted by `create`. */
  export const KINDS: readonly IParams["kind"][] = kindsOf<IParams["kind"]>({
    single: true,
    double: true,
  });

  /** The names a caller may choose from, by the parameter that takes them. */
  export const CHOICES = { kind: KINDS } as const;
}
