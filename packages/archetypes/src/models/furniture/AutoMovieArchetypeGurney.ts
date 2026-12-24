import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import { createGurneyArchetype } from "../../internal/bed-geometry/createGurneyArchetype";
import { type AutoMovieArchetypeBed } from "./AutoMovieArchetypeBed";

/** Constructs a stretcher that rolls and lifts, with long-edge seat frames. */
export namespace AutoMovieArchetypeGurney {
  /**
   * Build a stretcher with its litter at `litter`, on four swivel casters.
   *
   * @param params Optional ID and fixed values in the stretcher bands. The ID
   *   defaults to `bed`.
   * @param seed Numeric seed for omitted dimensions. Without it an omitted
   *   dimension is reported.
   * @returns The admitted model or independent authored input findings.
   */
  export function create(
    params: AutoMovieArchetypeGurney.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeGurney.Affordance,
    AutoMovieArchetypeBed.Dimension
  > {
    return createGurneyArchetype(params, seed);
  }

  /**
   * Patient and base footprint, litter height and mattress thickness in metres,
   * plus empty stretcher mass in kilograms.
   */
  export type Dimension =
    | "length"
    | "litter"
    | "mass"
    | "overallLength"
    | "overallWidth"
    | "thickness"
    | "width";

  /**
   * The affordance ids. The stretcher's head is toward `-Z`:
   *
   * - `top`: the mattress's top, the `litter` height plus the mattress
   *   `thickness` above the floor, an unrotated surface frame at its centre,
   *   `width` along `X` by `length` along `Z`, where a patient lies.
   * - `leftSide`, `rightSide`: the mattress's long edges on `+X` and `-X`, seats
   *   facing outward where a patient sits on the edge. Each frame sits at the
   *   edge's middle with `+Y` up; the seat runs the `length` and reaches half
   *   the `width` in.
   *
   * - `lift`, `liftStage` and each caster's `Swivel` and `Roll`: the joints under
   *   the litter, `AutoMovieArchetypeBed.CareJoint`.
   * - `leftRailGrip`, `rightRailGrip`, `leftRailDrop` and `rightRailDrop`: present where the build has a
   *   `siderail`, as on a hospital bed, with the channels `leftRailRelease` and
   *   `rightRailRelease`.
   *
   * The channel `brake` above 0 holds every caster at the turn and the roll it has.
   *
   * It has no lift grips: it stands on casters and is rolled. Its model has no
   * push handle, so a hand moves it at a rail or at the edge at `leftSide` or
   * `rightSide`.
   */
  export type Affordance =
    | AutoMovieArchetypeBed.CareJoint
    | AutoMovieArchetypeBed.CareRail
    | "leftSide"
    | "rightSide"
    | "top";

  /**
   * Optional ID, build and values in the stretcher bands or a specimen's,
   * including litter height and empty body mass.
   */
  export interface IParams extends Pick<
    AutoMovieArchetypeBed.IParams,
    | "location"
    | "id"
    | "width"
    | "length"
    | "overallLength"
    | "overallWidth"
    | "litter"
    | "thickness"
    | "mass"
    | "sizes"
    | "squeeze"
  > {
    /** What it is made to, over `AutoMovieArchetypeBed.BUILD.gurney`. */
    build?: Partial<AutoMovieArchetypeBed.IGurneyBuild>;

    /** What differs from `AutoMovieArchetypeBed.COLORS.gurney`, as `#rrggbb`. */
    colors?: Readonly<Partial<AutoMovieArchetypeBed.IColors["gurney"]>>;
  }
}
