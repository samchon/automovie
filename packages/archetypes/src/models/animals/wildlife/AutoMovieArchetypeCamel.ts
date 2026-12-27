import type {
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { kindsOf } from "../../../internal/authored-measures/kindsOf";
import { CAMEL_COHORTS_MEASURES } from "../../../internal/quadruped-anatomy/CAMEL_COHORTS_MEASURES";
import { CAMEL_COLORS } from "../../../internal/quadruped-anatomy/CAMEL_COLORS";
import { CAMEL_CONSTRUCTION } from "../../../internal/quadruped-anatomy/CAMEL_CONSTRUCTION";
import { CAMEL_HUMPS } from "../../../internal/quadruped-anatomy/CAMEL_HUMPS";
import type { CamelCohortsName } from "../../../internal/quadruped-anatomy/CamelCohortsName";
import { createCamel } from "../../../internal/quadruped-anatomy/createCamel";
import type { CreateCohortQuadrupedAffordance } from "../../../internal/quadruped-placement/CreateCohortQuadrupedAffordance";
import type { ICreateCohortQuadrupedParams as IcreateCohortQuadrupedParams } from "../../../internal/quadruped-placement/ICreateCohortQuadrupedParams";
import { declareCamelPart } from "../../../internal/animal-parts/declareCamelPart";
import type { AutoMovieArchetypeQuadrupedBody } from "../domestic/AutoMovieArchetypeQuadrupedBody";
import { AutoMovieArchetypeQuadrupedEquipment } from "../domestic/AutoMovieArchetypeQuadrupedEquipment";
import type { AutoMovieArchetypeQuadrupedLead } from "../domestic/AutoMovieArchetypeQuadrupedLead";

/** A camel, by default a dromedary, with an optional pack and lead. */
export namespace AutoMovieArchetypeCamel {
  /**
   * A coarse dromedary reference with an explicitly authored pack or lead, or
   * another camel by the author's own build and humps.
   *
   * @param params Positive authored whole-model kilograms, optional fixed
   *   reference, build, humps and equipment.
   * @param seed Chooses the cohort where none is named.
   * @returns The authored model and its measurement choices.
   */
  export function create(
    params: AutoMovieArchetypeCamel.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<CreateCohortQuadrupedAffordance> {
    return createCamel(params, seed);
  }

  /**
   * Pooled reference and authored complete mass; neither class
   * nor overall source supplied weight.
   */
  export const REFERENCE: Readonly<Required<Pick<IParams, "mass" | "cohort">>> =
    {
      mass: 450,
      cohort: "mauritanian-adult-female",
    };

  /**
   * The source gives no body weight, so complete model kilograms remain
   * required.
   */
  export interface IParams extends IcreateCohortQuadrupedParams {
    readonly location?: IAutoMovieCompilerLocation;
    /** Required authored complete kilograms; no reference row supplies mass. */
    mass: number;

    /** Fix one whole source vector; seeded omission draws among five groups. */
    cohort?: CamelCohortsName;

    /** Authored side pack. */
    equipment?: Pick<AutoMovieArchetypeQuadrupedEquipment.IParams, "pack">;

    /**
     * The humps along the back, `HUMPS` when absent. Two make a Bactrian camel,
     * and none leaves the back bare. Their parts are `hump`, `hump2` and so on.
     */
    humps?: readonly IHump[];

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /** What has a color of its own: the `coat` and the `tail`. */
  export type Colored = keyof typeof CAMEL_COLORS;

  /** The authored colors of a camel whose author states none. */
  export const COLORS: Readonly<Record<Colored, string>> = CAMEL_COLORS;

  /** The dromedary's one stock hump. */
  export const HUMPS: readonly IHump[] = CAMEL_HUMPS;

  /** One round hump on the back. */
  export interface IHump {
    /** Its radius over the height at the withers, a ratio. */
    radius: number;

    /**
     * How far its middle lies behind the trunk's midpoint, over the trunk's
     * length, a ratio; negative ahead of it.
     */
    behind: number;

    /**
     * How high its middle lies above the back, over the height at the withers, a
     * ratio; on the back when absent.
     */
    rise?: number;

    /** Its own color; the coat's when absent. */
    color?: string;
  }

  /** Estimated humps of a camel, as shares of its height and trunk. */
  export const CONSTRUCTION: Readonly<IConstruction> = CAMEL_CONSTRUCTION;

  /** The hump's size and place, the shape of `CONSTRUCTION`. */
  export interface IConstruction {
    /** The hump's radius over the height at the withers, a ratio. */
    humpRadius: number;

    /**
     * How far the hump sits behind the trunk's midpoint, over the trunk's
     * length, a ratio.
     */
    humpBehind: number;
  }

  /** The names a caller may choose from, by the parameter that takes them. */
  export const CHOICES = {
    cohort: kindsOf<CamelCohortsName>(CAMEL_COHORTS_MEASURES),
  } as const;

  /** What an author may state of a camel that is one part. */
  export interface IPartParams
    extends AutoMovieArchetypeQuadrupedBody.IAnimalPartParams {
    /** The measured group whose mean it is; that of {@link REFERENCE} when absent. */
    readonly cohort?: CamelCohortsName;

    /** The humps along the back, {@link HUMPS} when absent. */
    readonly humps?: readonly Readonly<Omit<IHump, "color">>[];

    /** A side pack, whose crossbars pass over every hump. */
    readonly equipment?: Pick<AutoMovieArchetypeQuadrupedEquipment.IParams, "pack">;

    /** Its collar and lead, which is stiff. */
    readonly lead?: Omit<AutoMovieArchetypeQuadrupedLead.IParams, "leadCord" | "colors">;
  }

  /**
   * Declare a camel as one part that stands on its `base`, with the bones of
   * `AutoMovieArchetypeQuadrupedBody.part`.
   *
   * It weighs the 450 kg of {@link REFERENCE} unless `massKg` states it.
   */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareCamelPart(params);
  }
}
