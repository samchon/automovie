import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import type { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";

import { AutoMovieArchetypeRefusal } from "../../core/AutoMovieArchetypeRefusal";

import { type AutoMovieArchetypeQuadrupedBody } from "../../animals/AutoMovieArchetypeQuadrupedBody";

import { AutoMovieArchetypeQuadrupedHeadAttachment } from "../../animals/AutoMovieArchetypeQuadrupedHeadAttachment";

import * as DeerCohorts from "./DeerCohorts";

import { buildDeerBody } from "./buildDeerBody";

import { DeerRecipe } from "./DeerRecipe";

import {
  createCohortQuadruped,
  type Affordance,
  type Addition,
} from "../quadruped-placement/createCohortQuadruped";

import { AutoMovieArchetypeDeer } from "../../animals/AutoMovieArchetypeDeer";

/**
 * A coarse adult Boso sika reference with sex-matched controls and male
 * antlers.
 */
export function createDeerArchetype(
  params: AutoMovieArchetypeDeer.IParams = {},
  seed?: number,
): AutoMovieArchetype<
  Affordance,
  AutoMovieArchetypeQuadrupedBody.Dimension
> {
  if (params.lead !== undefined && params.mass === undefined)
    throw new AutoMovieArchetypeRefusal({
      kind: "parameter",
      archetype: "deer",
      axis: "mass",
      value: null,
      feasible: { kind: "range", minimum: 0, maximum: null, unit: "kg" },
      reason:
        "the bare animal's cohort mean does not measure authored lead equipment",
      fix: "supply the complete authored model mass when adding equipment",
    });
  return createCohortQuadruped<DeerCohorts.Name>({
    kind: "deer",
    name: (cohort: DeerCohorts.Name): string =>
      cohort === "boso-adult-male"
        ? "adult male Boso sika prototype"
        : "adult female Boso sika prototype",
    names: DeerCohorts.NAMES,
    choices:
      params.antlers === true ? ["boso-adult-male"] : DeerCohorts.NAMES,
    reference: DeerCohorts.DEFAULT,
    cohort: params.cohort,
    references: DeerCohorts.MEASURES,
    body: (cohort: DeerCohorts.Name): AutoMovieArchetypeQuadrupedBody.IBody =>
      buildDeerBody(undefined, cohort),
    params,
    seed,
    prepare: (
      rig: AutoMovieArchetypeQuadrupedBody.IRig,
      cohort: DeerCohorts.Name,
    ): Addition | undefined => {
      if (cohort === "boso-adult-female") {
        if (params.antlers === true)
          throw new AutoMovieArchetypeRefusal({
            kind: "parameter",
            archetype: "deer",
            axis: "antlers",
            value: true,
            feasible: { kind: "alternatives", values: ["false"] },
            reason:
              "the female reference has no sourced male antler geometry",
            fix: "omit antlers or select the adult male reference",
          });
        return;
      }
      if (params.antlers === false) return;
      const radius: number =
        (DeerRecipe.ANTLERS.baseLong + DeerRecipe.ANTLERS.baseShort) / 4;
      const base: IAutoMovieVector3 =
        AutoMovieArchetypeQuadrupedHeadAttachment.attach(
          rig,
          {
            x: rig.poll.x + rig.headRadius,
            y: rig.poll.y + rig.headRadius,
            z: rig.poll.z,
          },
          radius,
        );
      const root: number = base.x - rig.poll.x;
      const lateral: number = DeerRecipe.ANTLERS.tipWidth / 2 - root;
      // A tip spacing wider than the beam leaves it no rise.
      const riseSquared: number =
        DeerRecipe.ANTLERS.curve * DeerRecipe.ANTLERS.curve -
        lateral * lateral;
      if (riseSquared <= 0)
        throw new RangeError(
          "The seated antler must preserve a positive beam rise at its declared length and tip spacing",
        );
      const rise: number = Math.sqrt(riseSquared);
      return (
        builder: AutoMovieArchetypeBuilder<
          Affordance,
          AutoMovieArchetypeQuadrupedBody.Dimension
        >,
      ): void => {
        for (const [side, sign] of [
          ["left", 1],
          ["right", -1],
        ] as const) {
          builder.rod(
            `${side}Antler`,
            radius,
            { x: rig.poll.x + sign * root, y: base.y, z: base.z },
            {
              x: rig.poll.x + (sign * DeerRecipe.ANTLERS.tipWidth) / 2,
              y: base.y + rise,
              z: base.z,
            },
            { color: "#b2a184" },
          );
          for (let i: number = 1; i <= DeerRecipe.CONSTRUCTION.tines; i++) {
            const share: number = i / (DeerRecipe.CONSTRUCTION.tines + 1);
            const startX: number =
              rig.poll.x + sign * (root + lateral * share);
            const startY: number = base.y + rise * share;
            const length: number =
              DeerRecipe.ANTLERS.curve * DeerRecipe.CONSTRUCTION.tineLength;
            builder.rod(
              `${side}AntlerTine${i}`,
              radius * DeerRecipe.CONSTRUCTION.tineRadius,
              { x: startX, y: startY, z: base.z },
              {
                x: startX,
                y: startY + length * Math.SQRT1_2,
                z: base.z + length * Math.SQRT1_2,
              },
              { color: "#b2a184" },
            );
          }
        }
      };
    },
  });
}
