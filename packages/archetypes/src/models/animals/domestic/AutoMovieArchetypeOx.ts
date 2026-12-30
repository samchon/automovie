import type {
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import type { IOxLimbSegments } from "../../../internal/quadruped-anatomy/IOxLimbSegments";
import { OX_COLORS } from "../../../internal/quadruped-anatomy/OX_COLORS";
import { OX_CONSTRUCTION } from "../../../internal/quadruped-anatomy/OX_CONSTRUCTION";
import { OX_EARS } from "../../../internal/quadruped-anatomy/OX_EARS";
import { OX_HORNS } from "../../../internal/quadruped-anatomy/OX_HORNS";
import { OX_LIMB_SEGMENTS } from "../../../internal/quadruped-anatomy/OX_LIMB_SEGMENTS";
import { createOxArchetype } from "../../../internal/quadruped-anatomy/createOxArchetype";
import type { CreateCohortQuadrupedAffordance } from "../../../internal/quadruped-placement/CreateCohortQuadrupedAffordance";
import type { ICreateCohortQuadrupedParams as IcreateCohortQuadrupedParams } from "../../../internal/quadruped-placement/ICreateCohortQuadrupedParams";
import { declareOxPart } from "../../../internal/animal-parts/declareOxPart";
import type { AutoMovieArchetypeQuadrupedBody } from "./AutoMovieArchetypeQuadrupedBody";
import { AutoMovieArchetypeQuadrupedEquipment } from "./AutoMovieArchetypeQuadrupedEquipment";
import type { AutoMovieArchetypeQuadrupedLead } from "./AutoMovieArchetypeQuadrupedLead";

/** A working ox with horns and optional yoke, pack and lead. */
export namespace AutoMovieArchetypeOx {
  /**
   * A coarse Kathani working-ox reference with horns and authored equipment,
   * declaring the roper's targets: `poll` at the top of the head, `horns` between the
   * horns' bases and `hind` between the hocks.
   *
   * @param params Authored whole-model kilograms, and optionally the ox's own
   *   build, horns and ears, a lead and a yoke or pack.
   * @param seed Unused by the one cohort, whose every measure is fixed.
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
   * - `horns`: on a horned ox, the middle between the horns' bases on the skull,
   *   facing up, as wide as the bases are apart.
   * - `hind`: the middle between the hocks, as wide as they are apart.
   */
  export type Affordance =
    | CreateCohortQuadrupedAffordance
    | "poll"
    | "horns"
    | "hind";

  /**
   * Authored mass and distances between the joints. Neither is a measured Kathani
   * population trait.
   */
  export const REFERENCE: Readonly<Pick<IParams, "mass" | "rig">> = {
    mass: 300,
    rig: OX_LIMB_SEGMENTS,
  };

  /**
   * The author states a positive total mass; no live weight was read for the
   * source cohort.
   */
  export interface IParams extends IcreateCohortQuadrupedParams {
    readonly location?: IAutoMovieCompilerLocation;
    /** The survey lacks neck and limb control lengths. Supply them in metres. */
    rig: Readonly<IOxLimbSegments>;

    /** Required: the whole mass in kilograms, since no source for a working ox was read. */
    mass: number;

    /** Yoke or pack, each with its explicitly authored physical dimensions. */
    equipment?: AutoMovieArchetypeQuadrupedEquipment.IParams;

    /**
     * The horns' own sizes, each the one of `HORNS` where it is absent, or false
     * for a polled ox. Without horns there is no `horns` place for a loop.
     */
    horns?: false | Readonly<Partial<IHorns>>;

    /**
     * The ears' own sizes, each the one of `EARS` where it is absent. Ears stated
     * in `build.body.head` take their place.
     */
    ears?: Readonly<Partial<IEars>>;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /** What has a color of its own: the `coat`, the `tail`, the `horns` and the `ears`. */
  export type Colored = keyof typeof OX_COLORS;

  /** The authored colors of an ox whose author states none. */
  export const COLORS: Readonly<Record<Colored, string>> = OX_COLORS;

  /** The stock horns. Their stock length and radius grow with the animal. */
  export const HORNS: Readonly<IHorns> = OX_HORNS;

  /** The stock ears. Their stock length and radius grow with the animal. */
  export const EARS: Readonly<IEars> = OX_EARS;

  /** A pair of straight horns, mirrored across the head. */
  export interface IHorns {
    /** Each horn's length from its base, metres. */
    length: number;

    /** Each horn's radius, metres. */
    radius: IAutoMovieModelDeclaration.IExpression<never>;

    /** How far each leans out, degrees from straight up. */
    lean: number;

    /** The distance between the bases, a share of the head's width. */
    apart: number;

    /** The bases' height over the poll, a share of the head's radius. */
    rise: number;
  }

  /** A pair of ears that stand straight out from the sides of the head. */
  export interface IEars {
    /** Each ear's length from its root, metres. */
    length: number;

    /** Each ear's radius, metres. */
    radius: IAutoMovieModelDeclaration.IExpression<never>;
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

  /** What an author may state of an ox that is one part. */
  export interface IPartParams
    extends AutoMovieArchetypeQuadrupedBody.IAnimalPartParams,
      Pick<IParams, "horns" | "ears"> {
    /** The lengths that the survey lacks; those of {@link REFERENCE} when absent. */
    readonly rig?: Readonly<IOxLimbSegments>;

    /** A yoke on the neck, a pack frame on the trunk, or both. */
    readonly equipment?: AutoMovieArchetypeQuadrupedEquipment.IParams;

    /** Its collar and lead, which is stiff. */
    readonly lead?: Omit<AutoMovieArchetypeQuadrupedLead.IParams, "leadCord">;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /**
   * Declare an ox as one part that stands on its `base`, with the bones of
   * `AutoMovieArchetypeQuadrupedBody.part` and the sites of {@link Affordance}.
   *
   * It weighs 300 kg, an estimate, unless `massKg` states it. The place `poll` is the head's
   * first joint and `hind` stays with the trunk, as in {@link create}.
   */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareOxPart(params);
  }
}
