import type { AutoMovieArchetype } from "../core/AutoMovieArchetype";
import type { AutoMovieArchetypeBuilder } from "../core/AutoMovieArchetypeBuilder";
import type { AutoMovieArchetypeDrawSession } from "../core/AutoMovieArchetypeDrawSession";
import type { IAutoMovieArchetypeBand } from "../core/IAutoMovieArchetypeBand";
import { AutoMovieArchetypeQuadrupedBody } from "./AutoMovieArchetypeQuadrupedBody";
import { AutoMovieArchetypeQuadrupedLead } from "./AutoMovieArchetypeQuadrupedLead";
import { DogRecipe } from "./dog/DogRecipe";
import { type DogCohort } from "./dog/typings/DogCohort";
import type { IDogBodyMeasures } from "./dog/structures/IDogBodyMeasures";
import { DOG_BODY_MEASURES } from "./dog/constants/DOG_BODY_MEASURES";
import { QuadrupedAnimal } from "./quadruped/QuadrupedAnimal";
import { buildDogBody } from "./dog/buildDogBody";
import { AutoMovieArchetypeUnits } from "../core/AutoMovieArchetypeUnits";
import type { IAutoMovieVector3 } from "@automovie/interface";
import { AutoMovieArchetypeQuadrupedHeadAttachment } from "./AutoMovieArchetypeQuadrupedHeadAttachment";
import { AutoMovieEngineVector3 } from "@automovie/engine";

/** Creates Husky stock bodies from Pet, Show and Sled cohort measurements. */
export namespace AutoMovieArchetypeDog {
  /**
   * Creates a coarse Husky rig from one complete morphometric cohort.
   *
   * Pet, Show and Sled supply distinct body proportions. Tack is optional. A
   * collar surrounds the neck and adds one straight lead with a grasp. An
   * omitted cohort limits collar width to the shortest selectable neck. A named
   * cohort admits that cohort's own width limit.
   *
   * @param params Required whole-model mass, plus optional ID, cohort, tempo
   *   and collar dimensions.
   * @param seed Draws an omitted cohort and tempo. Omit the seed for Pet and
   *   zero tempo displacement.
   * @returns The dog body with its authored mass and optional `lead` contact.
   * @throws {AutoMovieArchetypeRefusal} If a cohort, tempo, size or collar
   *   setting falls outside its admitted choices.
   */
  export function create(
    params: AutoMovieArchetypeDog.IParams,
    seed?: number,
  ): AutoMovieArchetype<
    AutoMovieArchetypeDog.Affordance,
    AutoMovieArchetypeQuadrupedBody.Dimension
  > {
    DogRecipe.positive("mass", params.mass, "kg");
    if (params.collar !== undefined)
      for (const key of DogRecipe.COLLAR_DIMENSIONS)
        DogRecipe.positive(`collar.${key}`, params.collar[key], "m");
    const draw: AutoMovieArchetypeDrawSession<AutoMovieArchetypeQuadrupedBody.Dimension> =
      new AutoMovieArchetypeDrawSession("dog", DogRecipe.UNITS, seed, params);
    const model: AutoMovieArchetypeDrawSession.IModel<
      DogCohort,
      AutoMovieArchetypeQuadrupedBody.Dimension
    > = draw.model("cohort", params.cohort, DogRecipe.MODELS);

    // The nonempty model catalogue guarantees a named cohort.
    const cohort: DogCohort = model.name!;
    const measures: Readonly<IDogBodyMeasures> = DOG_BODY_MEASURES[cohort];
    if (params.collar !== undefined)
      DogRecipe.positive(
        "collar.width",
        params.collar.width,
        "m",
        params.cohort === undefined
          ? Math.min(...Object.values(DogRecipe.NECK_LENGTHS))
          : DogRecipe.NECK_LENGTHS[cohort],
      );
    draw.dimensions({ tempo: DogRecipe.TEMPO });
    draw.derive("mass", params.mass);
    return QuadrupedAnimal({
      kind: "dog",
      id: params.id,
      name: `${cohort} Husky prototype`,
      body: buildDogBody(cohort),
      draw,
      add: (
        builder: AutoMovieArchetypeBuilder<
          AutoMovieArchetypeDog.Affordance,
          AutoMovieArchetypeQuadrupedBody.Dimension
        >,
        rig: AutoMovieArchetypeQuadrupedBody.IRig,
      ): void => {
        const radius: number =
          (measures.foreCircumference / (2 * Math.PI)) *
          AutoMovieArchetypeUnits.CENTIMETRE;
        for (const side of ["left", "right"] as const) {
          const base: IAutoMovieVector3 =
            AutoMovieArchetypeQuadrupedHeadAttachment.attach(
              rig,
              AutoMovieEngineVector3.create(
                ((side === "left" ? 1 : -1) *
                  measures.eyes *
                  AutoMovieArchetypeUnits.CENTIMETRE) /
                  2,
                rig.poll.y + rig.headRadius,
                rig.poll.z,
              ),
              radius,
            );
          builder.rod(
            `${side}Ear`,
            radius,
            base,
            {
              ...base,
              y: base.y + measures.ear * AutoMovieArchetypeUnits.CENTIMETRE,
            },
            { color: "#8a8c90" },
          );
        }
        if (params.collar !== undefined)
          DogRecipe.collar(builder, rig, params.collar);
      },
    });
  }

  /** Available contact `lead`, a rein grasp on the shaft of the fitted lead. */
  export type Affordance = "lead";

  /** Dimensions in metres of the optional collar and straight lead. */
  export interface ICollar extends AutoMovieArchetypeQuadrupedLead.IParams {}

  /**
   * Sets the required mass and optional provenance, timing and tack.
   *
   * Choose a named cohort to fit that neck. Omit the collar to build a bare
   * dog.
   */
  export interface IParams {
    /** Scene-unique model ID. Defaults to `dog`. */
    id?: string;
    /** Finite positive whole-model kilograms, including tack when fitted. */
    mass: number;
    /**
     * Morphometric cohort. An omitted cohort is drawn, with Pet as the seedless
     * default.
     */
    cohort?: DogCohort;
    /**
     * Stride-time displacement from the nominal clock, in standard deviations
     * from −1 to 1.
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
    Record<
      AutoMovieArchetypeQuadrupedBody.Dimension,
      AutoMovieArchetypeDrawSession.Unit
    >
  > = DogRecipe.UNITS;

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
  > = DogRecipe.MODELS;

  /**
   * Inclusive authored range from −1 to 1 stride-time standard deviations.
   *
   * The seedless midpoint is zero. The provenance retains the pooled canine
   * stride-time standard deviation of 0.13 s.
   */
  export const TEMPO: IAutoMovieArchetypeBand = DogRecipe.TEMPO;

  /**
   * Distances from neck to poll on the three generated neutral rigs, in metres.
   *
   * A named cohort uses its own clearance. An unrestricted cohort draw uses the
   * shortest of these measured rig lengths.
   */
  export const NECK_LENGTHS: Readonly<Record<DogCohort, number>> =
    DogRecipe.NECK_LENGTHS;

  /** Admission checks `width`, `thickness`, `leadLength` and `leadRadius`. */
  export const COLLAR_DIMENSIONS: readonly (keyof ICollar)[] =
    DogRecipe.COLLAR_DIMENSIONS;

  /**
   * Admits a positive dimension against an optional upper limit.
   *
   * @param axis Authoring field shown in a refusal.
   * @param value Dimension to admit, in `unit`.
   * @param unit Display unit for the admitted interval.
   * @param maximum Inclusive upper bound when supplied.
   * @throws {AutoMovieArchetypeRefusal} If the input is nonpositive or exceeds
   *   the supplied maximum.
   */
  export function positive(
    axis: string,
    value: number,
    unit: string,
    maximum?: number,
  ): void {
    DogRecipe.positive(axis, value, unit, maximum);
  }

  /**
   * Fits a collar and its `lead` contact to a dog's neutral neck.
   *
   * @param builder Dog under construction.
   * @param rig Neutral neck endpoints and radius.
   * @param tack Authored collar and lead lengths, in metres.
   * @throws {AutoMovieArchetypeRefusal} If an authored length is invalid or the
   *   collar exceeds the available neck length.
   */
  export function collar(
    builder: AutoMovieArchetypeBuilder<
      Affordance,
      AutoMovieArchetypeQuadrupedBody.Dimension
    >,
    rig: AutoMovieArchetypeQuadrupedBody.IRig,
    tack: ICollar,
  ): void {
    DogRecipe.collar(builder, rig, tack);
  }
}
