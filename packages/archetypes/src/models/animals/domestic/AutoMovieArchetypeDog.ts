import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { kindsOf } from "../../../internal/authored-measures/kindsOf";
import { DOG_COLORS } from "../../../internal/quadruped-anatomy/DOG_COLORS";
import { DOG_RECIPE_MODELS } from "../../../internal/quadruped-anatomy/DOG_RECIPE_MODELS";
import { type DogCohort } from "../../../internal/quadruped-anatomy/DogCohort";
import { QUADRUPED_UNITS } from "../../../internal/quadruped-anatomy/QUADRUPED_UNITS";
import { createDogArchetype } from "../../../internal/quadruped-anatomy/createDogArchetype";
import type { CreateCohortQuadrupedAffordance } from "../../../internal/quadruped-placement/CreateCohortQuadrupedAffordance";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";
import type { AutoMovieArchetypeEquid } from "../equid/AutoMovieArchetypeEquid";
import type { AutoMovieArchetypeQuadrupedBody } from "./AutoMovieArchetypeQuadrupedBody";
import type { AutoMovieArchetypeQuadrupedLead } from "./AutoMovieArchetypeQuadrupedLead";
import { declareDogPart } from "../../../internal/animal-parts/declareDogPart";

/** Creates Husky stock bodies from Pet, Show and Sled cohort measurements. */
export namespace AutoMovieArchetypeDog {
  /**
   * Creates a coarse Husky sized to one morphometric cohort.
   *
   * Pet, Show and Sled supply the body, neck and foot measurements. The limbs
   * take their segment ratios and neutral angles from the dm_control dog
   * skeleton because the cohort's tape landmarks are on the surface. An
   * optional collar surrounds the neck and adds a lead.
   *
   * Every proportion, size and joint range can be the author's own by `build`,
   * for another breed or a puppy.
   *
   * @param params Required whole-model mass, plus optional ID, cohort, build
   *   and collar dimensions.
   * @param seed Needed when the cohort is omitted.
   */
  export function create(
    params: AutoMovieArchetypeDog.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeDog.Affordance
  > {
    return createDogArchetype(params, seed);
  }

  /**
   * The joints and sites of every four-legged animal. A dog has its joints, each
   * under its bone's ID, and with a collar the contact `lead`, a rein grasp on the
   * shaft of the lead, and `leadRing`, where the lead is fast to the collar.
   */
  export type Affordance = CreateCohortQuadrupedAffordance;

  /** What has a color of its own: the `coat`, with the ears, and the `tail`. */
  export type Colored = keyof typeof DOG_COLORS;

  /** The authored colors of a dog whose author states none. */
  export const COLORS: Readonly<Record<Colored, string>> = DOG_COLORS;

  /** Dimensions in metres of the optional collar and lead. */
  export type ICollar = AutoMovieArchetypeQuadrupedLead.IParams;

  /**
   * Sets the required mass and optional provenance and tack.
   *
   * Omit the collar to build a bare dog.
   */
  export interface IParams extends AutoMovieArchetypeDetail.IOptions {
    readonly location?: IAutoMovieCompilerLocation;
    /** Scene-unique model ID. Defaults to `dog`. */
    id?: string;
    /**
     * Finite positive whole-model kilograms, including tack when fitted.
     *
     * @exclusiveMinimum 0
     */
    mass: number;
    /**
     * Morphometric cohort. A seed selects one complete row.
     */
    cohort?: DogCohort;
    /**
     * What makes this dog another breed, age or individual than its cohort's
     * mean Husky. Limbs stated by `lengths` with both limbs and by `stance` take
     * the place of the stock dog's limb chains.
     */
    build?: AutoMovieArchetypeQuadrupedBody.IBuild;
    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;
    /** Authored neck fitting and lead. Omit it for a bare dog. */
    collar?: ICollar;
    /** A saddle, a harness or other tack, laid on this animal's own body. */
    tack?: AutoMovieArchetypeEquid.IWornTack;
  }

  /**
   * A preset of 22 kg, an estimate.
   *
   * Pass that mass explicitly to `create`. The cohort measurement table
   * supplies separate heights and girths.
   */
  export const REFERENCE: Readonly<Pick<IParams, "mass">> = { mass: 22 };

  /** Metres for withers height, girth and collar width, kilograms for mass. */
  export const UNITS: Readonly<
    Record<AutoMovieArchetypeQuadrupedBody.Dimension, AutoMovieModelUnit>
  > = QUADRUPED_UNITS;

  /**
   * Preserves each cohort's measured withers-height and girth pair in metres.
   *
   * The draw takes both measurements from one row.
   */
  export const MODELS: Readonly<
    Record<
      DogCohort,
      Readonly<
        Partial<Record<AutoMovieArchetypeQuadrupedBody.Dimension, number>>
      >
    >
  > = DOG_RECIPE_MODELS;

  /** The names a caller may choose from, by the parameter that takes them. */
  export const CHOICES = {
    cohort: kindsOf<DogCohort>(DOG_RECIPE_MODELS),
  } as const;

  /** What an author may state of a dog that is one part. */
  export interface IPartParams
    extends AutoMovieArchetypeQuadrupedBody.IAnimalPartParams {
    /** The measured Huskies whose mean it is; `sled` when absent. */
    readonly cohort?: DogCohort;

    /** Its collar and lead, which is stiff; a bare dog when absent. */
    readonly collar?: Omit<ICollar, "leadCord" | "colors">;
  }

  /**
   * Declare a dog as one part that stands on its `base`, with the bones of
   * `AutoMovieArchetypeQuadrupedBody.part`.
   *
   * It weighs 22 kg, an estimate, unless `massKg` states it. A collar adds the site `lead` on
   * the middle of the lead and `leadRing` where that leaves the collar.
   */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareDogPart(params);
  }
}
