import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { declareClimbingHoldPart } from "../../../internal/architecture-parts/declareClimbingHoldPart";
import { dressModel } from "../../../internal/detail-forms/dressModel";
import { CLIMBING_HOLD_COLOR } from "../../../internal/mounted-fixtures/CLIMBING_HOLD_COLOR";
import { CLIMBING_HOLD_UNITS } from "../../../internal/mounted-fixtures/CLIMBING_HOLD_UNITS";
import { createClimbingHoldArchetype } from "../../../internal/mounted-fixtures/createClimbingHoldArchetype";
import { FITTING_DETAILS } from "../../../internal/prop-detail/FITTING_DETAILS";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";

/** Declares a ledge on a wall for the hands and toes of a climber. */
export namespace AutoMovieArchetypeClimbingHold {
  /**
   * A wall-mounted climbing ledge with a lip grip and a separate flat toe
   * patch.
   *
   * The mounting face lies at Z = 0, the base is at Y = 0, and the occupied
   * rectangle projects along +Z toward the performer. Width runs along X. The
   * grip lies along the upper lip and the toe patch is the whole top face.
   *
   * @param params Source location, authored dimensions and optional scene id.
   * @param seed Optional compiler seed.
   * @returns A model declaration for the compiler.
   */
  export function create(
    params: AutoMovieArchetypeClimbingHold.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeClimbingHold.Affordance,
    AutoMovieArchetypeClimbingHold.Dimension
  > {
    const { detail, ...physical } = params;
    return dressModel(
      createClimbingHoldArchetype(physical, seed),
      detail,
      FITTING_DETAILS.climbingHold,
    );
  }

  /**
   * The affordance ids:
   *
   * - `grip`: the ledge's upper front lip, `depth` out from the wall at the top
   *   `rise`, a handle the fingers hook over in a hook grip along the ledge's
   *   whole `width`. Its frame sits at the lip's middle with `+X` along it and
   *   `+Y` out along `+Z`; the grasp exists at one turn only.
   * - `toe`: the ledge's whole top face, an unrotated surface frame at its centre
   *   with `+Y` up, `width` along `X` by `depth` along `Z`, where a foot
   *   stands.
   */
  export type Affordance = "grip" | "toe";

  /**
   * Width along X, rise along Y and projected depth along Z in metres, plus
   * mass in kilograms.
   */
  export type Dimension = "width" | "rise" | "depth" | "mass";

  /** Source location, author-supplied dimensions and optional model id. */
  export interface IParams
    extends Partial<Record<Dimension, number>>, AutoMovieArchetypeDetail.IOptions {
    /** Source position of the authored model declaration. */
    location?: IAutoMovieCompilerLocation;

    /** The scene's model identifier, `climbingHold` when omitted. */
    id?: string;

    /** The hold's color as `#rrggbb`, {@link COLOR} when omitted. */
    color?: string;
  }

  /** The authored color of a hold. */
  export const COLOR: string = CLIMBING_HOLD_COLOR;

  /** Units recorded in the model's draw provenance. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    CLIMBING_HOLD_UNITS;

  /** Reference measurements in metres and kilograms. */
  export const REFERENCE = {
    width: 0.14,
    rise: 0.045,
    depth: 0.11,
    mass: 0.6,
  } as const;

  /** Parameters for declaring a climbing hold as a reusable part. */
  export interface IPartParams
    extends Readonly<
      Partial<Record<Dimension, IAutoMovieModelDeclaration.IBind<number, string>>>
    > {
    /** Flat sRGB color in place of {@link COLOR}, `#rrggbb`. */
    readonly color?: string;
  }

  /**
   * Declare a wall-mounted climbing hold as a reusable part exposing `grip` and `toe` sites.
   * Supports `detail: "low"` and `detail: "high"` (undercut sculpted ledge) on its use.
   */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareClimbingHoldPart(params);
  }
}
