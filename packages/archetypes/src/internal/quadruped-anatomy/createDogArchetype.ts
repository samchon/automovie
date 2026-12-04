import { AutoMovieEngineVector3 } from "@automovie/engine";

import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import type { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";

import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";

import { AutoMovieArchetypeUnits } from "../../core/AutoMovieArchetypeUnits";

import { AutoMovieArchetypeQuadrupedBody } from "../../animals/AutoMovieArchetypeQuadrupedBody";

import { AutoMovieArchetypeQuadrupedHeadAttachment } from "../../animals/AutoMovieArchetypeQuadrupedHeadAttachment";

import * as DogRecipe from "./DogRecipe";

import { buildDogBody } from "./buildDogBody";

import { DOG_BODY_MEASURES } from "./DOG_BODY_MEASURES";

import type { IDogBodyMeasures } from "./IDogBodyMeasures";

import { type DogCohort } from "./DogCohort";

import { QuadrupedAnimal } from "../quadruped-placement/QuadrupedAnimal";

import { AutoMovieArchetypeDog } from "../../animals/AutoMovieArchetypeDog";

/** Creates a coarse Husky rig from one complete morphometric cohort. */
export function createDogArchetype(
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
