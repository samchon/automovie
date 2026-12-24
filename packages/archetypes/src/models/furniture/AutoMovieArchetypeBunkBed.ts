import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import { createBunkBedArchetype } from "../../internal/bed-geometry/createBunkBedArchetype";
import { type AutoMovieArchetypeBed } from "./AutoMovieArchetypeBed";

/** Constructs two stacked mattress surfaces with upper guards and a ladder. */
export namespace AutoMovieArchetypeBunkBed {
  /**
   * Build a bunk bed, by the published sizes with two 0.90 by 2.00 metre
   * mattresses.
   *
   * @param params Optional ID and fixed dimensions from the bunk bands. The ID
   *   defaults to `bed`.
   * @param seed Numeric seed for omitted settings. Without it an omitted
   *   setting is reported.
   * @returns The admitted model or independent authored input findings.
   */
  export function create(
    params: AutoMovieArchetypeBunkBed.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeBunkBed.Affordance,
    AutoMovieArchetypeBed.Dimension
  > {
    return createBunkBedArchetype(params, seed);
  }

  /**
   * Mattress and outer frame geometry in metres, including `gap` between
   * supports and `clearance` to the lower support, plus mass in kilograms.
   */
  export type Dimension =
    | "clearance"
    | "gap"
    | "height"
    | "length"
    | "mass"
    | "overallLength"
    | "overallWidth"
    | "thickness"
    | "width";

  /**
   * The affordance ids. The bed's head is toward `-Z`:
   *
   * - `top`: the lower mattress's top, `clearance` plus the mattress
   *   `thickness` above the floor, an unrotated surface frame at its centre,
   *   `width` along `X` by `length` along `Z`, where a sleeper lies.
   * - `leftSide`, `rightSide`: the lower mattress's long edges on `+X` and `-X`,
   *   seats facing outward where a person sits on the bed's edge. Each frame
   *   sits at the edge's middle with `+Y` up; the seat runs the bed's `length`
   *   and reaches half the `width` in.
   * - `upperTop`: the upper mattress's top, framed like `top`; the upper
   *   mattress rests `gap` above the lower one.
   * - `guardGrip`: the continuous guardrail along the upper bed's `-X` side, a bar a
   *   hand grips in a power grip round it, its top the build's `guardRise` above the
   *   thickest upper mattress. It runs between the posts, framed at its middle
   *   with `+X` along `+Z` and `+Y` pointing out along `-X`; any turn about it
   *   is the same grasp.
   * - `ladderGrip`: the ladder's upright stile at the foot of the `+X` side, a bar
   *   along `+Y`, and `rung0`, `rung1` and so on from the floor up, bars along
   *   `+Z` to the foot's post.
   * - `frontLeftGrip`, `frontRightGrip`, `rearLeftGrip`, `rearRightGrip`: hook
   *   grips under the lower frame's long edges near the corners, `+Y` down, left
   *   `+X`, front `+Z`, where two people lift the bed.
   */
  export type Affordance =
    | "frontLeftGrip"
    | "frontRightGrip"
    | "guardGrip"
    | "ladderGrip"
    | `rung${number}`
    | "leftSide"
    | "rearLeftGrip"
    | "rearRightGrip"
    | "rightSide"
    | "top"
    | "upperTop";

  /**
   * Optional ID, build and bunk dimensions, published or a specimen's, including
   * mattress thickness and empty bed mass.
   */
  export interface IParams extends Pick<
    AutoMovieArchetypeBed.IParams,
    | "location"
    | "id"
    | "width"
    | "length"
    | "height"
    | "thickness"
    | "overallLength"
    | "overallWidth"
    | "clearance"
    | "gap"
    | "mass"
    | "sizes"
    | "squeeze"
  > {
    /** What it is made to, over `AutoMovieArchetypeBed.BUILD.bunk`. */
    build?: Partial<AutoMovieArchetypeBed.IBunkBuild>;

    /** What differs from `AutoMovieArchetypeBed.COLORS.bunk`, as `#rrggbb`. */
    colors?: Readonly<Partial<AutoMovieArchetypeBed.IColors["bunk"]>>;
  }
}
