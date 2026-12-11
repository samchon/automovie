import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieArchetypeDog } from "../../animals/AutoMovieArchetypeDog";
import { AutoMovieArchetypeQuadrupedBody } from "../../animals/AutoMovieArchetypeQuadrupedBody";
import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import type { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { AutoMovieArchetypeRefusal } from "../../core/AutoMovieArchetypeRefusal";
import { AutoMovieArchetypeUnits } from "../../core/AutoMovieArchetypeUnits";
import { QuadrupedAnimal } from "../quadruped-placement/QuadrupedAnimal";
import { refusedArchetypeConstruction } from "../seeded-parameters/refusedArchetypeConstruction";
import { DOG_BODY_MEASURES } from "./DOG_BODY_MEASURES";
import { DOG_RECIPE_COLLAR_DIMENSIONS } from "./DOG_RECIPE_COLLAR_DIMENSIONS";
import { DOG_RECIPE_MODELS } from "./DOG_RECIPE_MODELS";
import { DOG_RECIPE_NECK_LENGTHS } from "./DOG_RECIPE_NECK_LENGTHS";
import { DOG_RECIPE_TEMPO } from "./DOG_RECIPE_TEMPO";
import { DOG_RECIPE_UNITS } from "./DOG_RECIPE_UNITS";
import { type DogCohort } from "./DogCohort";
import type { IDogBodyMeasures } from "./IDogBodyMeasures";
import { attachQuadrupedHeadAttachmentArchetype } from "./attachQuadrupedHeadAttachmentArchetype";
import { buildDogBody } from "./buildDogBody";
import { collarDogRecipe } from "./collarDogRecipe";
import { positiveDogRecipe } from "./positiveDogRecipe";
import { rigQuadrupedBodyArchetype } from "./rigQuadrupedBodyArchetype";

/** Creates a coarse Husky rig from one complete morphometric cohort. */
export function createDogArchetype(
  params: AutoMovieArchetypeDog.IParams,
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeDog.Affordance,
  AutoMovieArchetypeQuadrupedBody.Dimension
> {
  const errors: AutoMovieArchetypeRefusal[] = [];
  const mass: AutoMovieArchetypeRefusal | undefined =
    positiveDogRecipe("mass", params.mass, "kg");
  if (mass !== undefined) errors.push(mass);
  const draw: AutoMovieArchetypeDrawSession<AutoMovieArchetypeQuadrupedBody.Dimension> =
    new AutoMovieArchetypeDrawSession("dog", DOG_RECIPE_UNITS, seed, params, errors);
  const model: AutoMovieArchetypeDrawSession.IModel<
    DogCohort,
    AutoMovieArchetypeQuadrupedBody.Dimension
  > = draw.model("cohort", params.cohort, DOG_RECIPE_MODELS);

  if (params.collar !== undefined) {
    const neck: number | undefined =
      params.cohort === undefined
        ? Math.min(...Object.values(DOG_RECIPE_NECK_LENGTHS))
        : model.name === undefined
          ? undefined
          : DOG_RECIPE_NECK_LENGTHS[model.name];
    for (const key of DOG_RECIPE_COLLAR_DIMENSIONS) {
      const error: AutoMovieArchetypeRefusal | undefined = positiveDogRecipe(
        `collar.${key}`,
        params.collar[key],
        "m",
        key === "width" ? neck : undefined,
      );
      if (error !== undefined) errors.push(error);
    }
  }
  draw.dimensions({ tempo: DOG_RECIPE_TEMPO });
  if (errors.length > 0) return refusedArchetypeConstruction(errors);
  const cohort: DogCohort | undefined = model.name;
  if (cohort === undefined) throw new Error("The dog recipe has no admitted cohort");
  const measures: Readonly<IDogBodyMeasures> = DOG_BODY_MEASURES[cohort];
  draw.derive("mass", params.mass);
  const body: AutoMovieArchetypeQuadrupedBody.IBody = buildDogBody(cohort);
  const rig: AutoMovieArchetypeQuadrupedBody.IRig =
    rigQuadrupedBodyArchetype(body, draw.values);
  const data: AutoMovieArchetype<
    AutoMovieArchetypeDog.Affordance,
    AutoMovieArchetypeQuadrupedBody.Dimension
  > = QuadrupedAnimal({
    kind: "dog",
    id: params.id,
    name: `${cohort} Husky prototype`,
    body,
    rig,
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
          attachQuadrupedHeadAttachmentArchetype(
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
        collarDogRecipe(builder, rig, params.collar);
    },
  });
  return { success: true, value: data };
}
