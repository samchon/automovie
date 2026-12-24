import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import { createHospitalBedArchetype } from "../../internal/bed-geometry/createHospitalBedArchetype";
import { type AutoMovieArchetypeBed } from "./AutoMovieArchetypeBed";

/** Constructs a hospital bed that rolls, lifts, sits up and drops its rails. */
export namespace AutoMovieArchetypeHospitalBed {
  /**
   * Build a hospital bed flat and with raised rails, its litter at `litter`.
   *
   * The side seats mark the long mattress edges, which a raised rail stands
   * before. `top` and the side seats span the whole flat mattress; under a
   * turned backrest only their foot part still lies on it.
   *
   * @param params Optional ID and fixed dimensions in the hospital bed bands.
   *   The ID defaults to `bed`.
   * @param seed Numeric seed for omitted dimensions. Without it an omitted
   *   dimension is reported.
   * @returns The admitted model or independent authored input findings.
   */
  export function create(
    params: AutoMovieArchetypeHospitalBed.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeHospitalBed.Affordance,
    AutoMovieArchetypeBed.Dimension
  > {
    return createHospitalBedArchetype(params, seed);
  }

  /**
   * Patient and outer frame dimensions, litter height, mattress thickness and
   * rail rise in metres, plus mass in kilograms.
   */
  export type Dimension =
    | "length"
    | "litter"
    | "mass"
    | "overallLength"
    | "overallWidth"
    | "rail"
    | "thickness"
    | "width";

  /**
   * The affordance ids. The bed's head is toward `-Z`:
   *
   * - `top`: the mattress's top, the `litter` height plus the mattress
   *   `thickness` above the floor, an unrotated surface frame at its centre,
   *   `width` along `X` by `length` along `Z`, where a patient lies.
   * - `leftSide`, `rightSide`: the mattress's long edges on `+X` and `-X`, seats
   *   facing outward where a patient sits on the edge. Each frame sits at the
   *   edge's middle with `+Y` up; the seat runs the `length` and reaches half
   *   the `width` in.
   * - `leftRailGrip`, `rightRailGrip`: the siderails' tops on `+X` and `-X`, the
   *   `rail` rise above the mattress, bars a hand grips in a power grip along
   *   the mattress's `length`. Each frame sits at the rail's middle with `+X`
   *   along `+Z` and `+Y` pointing out from the bed; the flat panel top makes
   *   the grasp repeat after half a turn.
   *
   * - `lift`, `liftStage` and each caster's `Swivel` and `Roll`: the joints under
   *   the litter, `AutoMovieArchetypeBed.CareJoint`.
   * - `backrestTurn`: turns the head section up about the mattress's upper crease.
   * - `leftRailDrop`, `rightRailDrop`: let a rail down by its rise, until its top
   *   is level with the mattress. A raised rail is held until the channel
   *   `leftRailRelease` or `rightRailRelease` is above 0.
   *
   * The channel `brake` above 0 holds every caster at the turn and the roll it has.
   *
   * It has no lift grips: it stands on casters and is rolled, by a hand on
   * `leftRailGrip` or `rightRailGrip`.
   */
  export type Affordance =
    | AutoMovieArchetypeBed.CareJoint
    | AutoMovieArchetypeBed.CareRail
    | "backrestTurn"
    | "leftSide"
    | "rightSide"
    | "top";

  /**
   * Optional ID, build and values in the hospital bed bands or a specimen's,
   * including litter height, rail rise and empty mass.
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
    | "rail"
    | "mass"
    | "sizes"
    | "squeeze"
  > {
    /** What it is made to, over `AutoMovieArchetypeBed.BUILD.hospital`. */
    build?: Partial<AutoMovieArchetypeBed.IHospitalBuild>;

    /** What differs from `AutoMovieArchetypeBed.COLORS.hospital`, as `#rrggbb`. */
    colors?: Readonly<Partial<AutoMovieArchetypeBed.IColors["hospital"]>>;
  }
}
