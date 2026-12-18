import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";
import { DOG_RECIPE_MODELS } from "../../../internal/quadruped-anatomy/DOG_RECIPE_MODELS";
import { DOG_RECIPE_TEMPO } from "../../../internal/quadruped-anatomy/DOG_RECIPE_TEMPO";
import { type DogCohort } from "../../../internal/quadruped-anatomy/DogCohort";
import { QUADRUPED_UNITS } from "../../../internal/quadruped-anatomy/QUADRUPED_UNITS";
import { createDogArchetype } from "../../../internal/quadruped-anatomy/createDogArchetype";
import type { AutoMovieArchetypeQuadrupedBody } from "./AutoMovieArchetypeQuadrupedBody";
import type { AutoMovieArchetypeQuadrupedLead } from "./AutoMovieArchetypeQuadrupedLead";

/** Creates Husky stock bodies from Pet, Show and Sled cohort measurements. */
export namespace AutoMovieArchetypeDog {
  /**
   * Creates a coarse Husky sized to one morphometric cohort.
   *
   * Pet, Show and Sled supply the body, neck and foot measurements. The limbs
   * take their segment ratios and neutral angles from the dm_control dog
   * skeleton because the cohort's tape landmarks are on the surface. An
   * optional collar surrounds the neck and adds a straight lead.
   *
   * @param params Required whole-model mass, plus optional ID, cohort, tempo
   *   and collar dimensions.
   * @param seed Draws an omitted cohort and tempo. Omit the seed for Pet and
   *   zero tempo displacement.
   * @returns The dog or independent findings for its cohort, mass, tempo and
   *   collar.
   */
  export function create(
    params: AutoMovieArchetypeDog.IParams,
    seed?: number,
  ): AutoMovieArchetype.IConstruction<
    AutoMovieArchetypeDog.Affordance,
    AutoMovieArchetypeQuadrupedBody.Dimension
  > {
    return createDogArchetype(params, seed);
  }

  /**
   * The joints, each under its bone's ID, and the contact `lead`, a rein grasp
   * on the shaft of the fitted lead.
   */
  export type Affordance = "lead" | AutoMovieArchetypeQuadrupedBody.Bone;

  /** Dimensions in metres of the optional collar and straight lead. */
  export interface ICollar extends AutoMovieArchetypeQuadrupedLead.IParams {}

  /**
   * Sets the required mass and optional provenance and tack.
   *
   * Omit the collar to build a bare dog.
   */
  export interface IParams {
    /** Scene-unique model ID. Defaults to `dog`. */
    id?: string;
    /**
     * Finite positive whole-model kilograms, including tack when fitted.
     *
     * @exclusiveMinimum 0
     */
    mass: number;
    /**
     * Morphometric cohort. An omitted cohort is drawn, with Pet as the seedless
     * default.
     */
    cohort?: DogCohort;
    /**
     * Stride-time coordinate from -1 to 1 (`TEMPO`). The model keeps it as the
     * dimension `tempo`; give it to the gait as `body.tempo`.
     */
    tempo?: number;
    /** Authored neck fitting and straight lead. Omit it for a bare dog. */
    collar?: ICollar;
  }

  /**
   * A 22 kg authoring preset for the gallery's specimen.
   *
   * Pass that mass explicitly to `create`. The cohort measurement table
   * supplies separate heights and girths.
   */
  export const REFERENCE: Readonly<Pick<IParams, "mass">> = { mass: 22 };

  /** Metres for withers height and girth, kilograms for mass, no unit for tempo. */
  export const UNITS: Readonly<
    Record<AutoMovieArchetypeQuadrupedBody.Dimension, AutoMovieModelUnit>
  > = QUADRUPED_UNITS;

  /**
   * Preserves each cohort's measured withers-height and girth pair in metres.
   *
   * The draw takes both measurements from one row. Pet first supplies the
   * seedless pair 0.5692 m and 0.6723 m.
   */
  export const MODELS: Readonly<
    Record<
      DogCohort,
      Readonly<
        Partial<Record<AutoMovieArchetypeQuadrupedBody.Dimension, number>>
      >
    >
  > = DOG_RECIPE_MODELS;

  /** The stride-time coordinate's band. */
  export const TEMPO: IAutoMovieArchetypeBand = DOG_RECIPE_TEMPO;
}
