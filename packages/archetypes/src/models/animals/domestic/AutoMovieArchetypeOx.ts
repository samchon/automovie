import type { IAutoMovieCompilerLocation, IAutoMovieModelDeclaration } from "@automovie/interface";
import type { IOxLimbSegments } from "../../../internal/quadruped-anatomy/IOxLimbSegments";
import { OX_LIMB_SEGMENTS } from "../../../internal/quadruped-anatomy/OX_LIMB_SEGMENTS";
import { OX_CONSTRUCTION } from "../../../internal/quadruped-anatomy/OX_CONSTRUCTION";
import { createOxArchetype } from "../../../internal/quadruped-anatomy/createOxArchetype";
import type { CreateCohortQuadrupedAffordance } from "../../../internal/quadruped-placement/CreateCohortQuadrupedAffordance";
import type { ICreateCohortQuadrupedParams as IcreateCohortQuadrupedParams } from "../../../internal/quadruped-placement/ICreateCohortQuadrupedParams";
import { AutoMovieArchetypeQuadrupedEquipment } from "./AutoMovieArchetypeQuadrupedEquipment";

/** A working ox with horns and optional yoke, pack and lead. */
export namespace AutoMovieArchetypeOx {
  /**
   * A coarse Kathani working-ox reference with horns and authored equipment,
   * declaring the roper's targets: `poll` at the top of the head, `horns` between the
   * horns' bases and `hind` between the hocks.
   *
   * @param params Authored whole-model kilograms, optional lead and yoke/pack
   *   dimensions.
   * @param seed Chooses a tempo when omitted.
   * @returns The model with the requested equipment and fit limits.
   */
  export function create(
    params: AutoMovieArchetypeOx.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<Affordance> {
    return createOxArchetype(params, seed);
  }

  /**
   * The affordance ids: those of every quadruped and its equipment, and the
   * places a roper's loop closes on, each a surface.
   *
   * - `poll`: the top of the head, facing up, as wide as the head.
   * - `horns`: the middle between the horns' bases on the skull, facing up, as
   *   wide as the bases are apart.
   * - `hind`: the middle between the hocks, as wide as they are apart.
   */
  export type Affordance =
    | CreateCohortQuadrupedAffordance
    | "poll"
    | "horns"
    | "hind";

  /**
   * Explicit gallery mass and control distances. Neither is a measured Kathani
   * population trait.
   */
  export const REFERENCE: Readonly<Pick<IParams, "mass" | "rig">> = {
    mass: 300,
    rig: OX_LIMB_SEGMENTS,
  };

  /**
   * Positive total mass is authored; no live weight was read for the source
   * cohort.
   */
  export interface IParams extends IcreateCohortQuadrupedParams {
    readonly location: IAutoMovieCompilerLocation;
    /** The survey lacks neck and limb control lengths. Supply them in metres. */
    rig: Readonly<IOxLimbSegments>;

    /** Required authored complete kilograms; no working-ox mass was measured. */
    mass: number;

    /** Yoke or pack, each with its explicitly authored physical dimensions. */
    equipment?: AutoMovieArchetypeQuadrupedEquipment.IParams;
  }

  /**
   * Radius/length ratios of coarse identifying rods; not anatomical
   * measurements.
   */
  export const CONSTRUCTION: Readonly<IConstruction> = OX_CONSTRUCTION;

  /**
   * The coarse horn and ear rods' proportions, the shape of `CONSTRUCTION`; not
   * anatomical measurements.
   */
  export interface IConstruction {
    /** Each horn rod's radius over its length, a ratio. */
    hornRadius: number;

    /** Each ear rod's radius over its length, a ratio. */
    earRadius: number;
  }
}
