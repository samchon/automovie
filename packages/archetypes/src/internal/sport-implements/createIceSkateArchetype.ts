import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeIceSkate } from "../../models/sport/equipment/AutoMovieArchetypeIceSkate";
import { angleLimit } from "../authored-measures/angleLimit";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { withReference } from "../authored-measures/withReference";
import { ICE_SKATE_REFERENCE } from "./ICE_SKATE_REFERENCE";
import { ICE_SKATE_UNITS } from "./ICE_SKATE_UNITS";
import { declareIceSkate } from "./declareIceSkate";

type Dimension = AutoMovieArchetypeIceSkate.Dimension;

/** How far an arc of this radius rises over the middle of a chord, to its ends. */
const sagitta = (chord: Dimension, radius: Dimension) =>
  ({
    operator: "/",
    left: {
      operator: "*",
      left: { dimension: chord },
      right: { dimension: chord },
    },
    right: { operator: "*", left: 8, right: { dimension: radius } },
  }) as const;

/** Declare a hockey skate. */
export function createIceSkateArchetype(
  params: AutoMovieArchetypeIceSkate.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<AutoMovieArchetypeIceSkate.Affordance, Dimension> {
  return declareIceSkate(
    withReference<Dimension>(
      {
        family: "iceSkate",
        units: ICE_SKATE_UNITS,
        seed,
        fixed: params,
        limits: {
          ...authoredLimits<Dimension>(ICE_SKATE_UNITS, {
            mass: "Weigh the complete assembly in kilograms.",
            width: "The boot has a width.",
            sole: "The boot has a sole.",
            collar: "The ankle shell has a height.",
            holder: "The holder lifts the boot off the runner.",
            steel: "The runner has a height.",
            thickness: "The runner is a steel bar.",
          }),
          flex: angleLimit(1, 45, "The ankle shell leans forward."),
        },
        laws: {
          grind: sagitta("thickness", "hollow"),
          rise: sagitta("blade", "rocker"),
        },
        constraints: [
          {
            terms: { hollow: 1, thickness: -0.5 },
            minimum: 0,
            reason: "The hollow's arc is as wide as the steel.",
          },
          {
            terms: { steel: 1, rise: -1, grind: -1 },
            minimum: 0.001,
            reason: "Steel is left over the rocker and the hollow.",
          },
          {
            terms: { foot: 1, toe: -1, cuffLength: -1 },
            minimum: 0,
            reason: "The toe cap ends ahead of the ankle shell.",
          },
          {
            terms: { width: 1, cuffWidth: -1 },
            minimum: 0,
            reason: "The ankle shell stands on the boot.",
          },
          {
            terms: { cuffWidth: 1, wall: -2 },
            minimum: 0.03,
            reason: "A leg fits inside the ankle shell.",
          },
          {
            terms: { cuffLength: 1, cuffWidth: -1 },
            minimum: 0,
            reason: "The ankle shell is longer than it is wide.",
          },
          {
            terms: { blade: 1, holderSpacing: -1, holderLength: -1 },
            minimum: 0,
            reason: "Both holders stand on the runner.",
          },
          {
            terms: { holderSpacing: 1, holderLength: -1 },
            minimum: 0,
            reason: "The two holders stand apart.",
          },
          {
            terms: { width: 1, holderWidth: -1 },
            minimum: 0,
            reason: "The holders stand under the boot.",
          },
        ],
      },
      ICE_SKATE_REFERENCE,
    ),
    params,
  );
}
