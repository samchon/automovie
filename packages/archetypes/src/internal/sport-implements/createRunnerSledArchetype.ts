import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeRunnerSled } from "../../models/sport/equipment/AutoMovieArchetypeRunnerSled";
import { angleLimit } from "../authored-measures/angleLimit";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { withReference } from "../authored-measures/withReference";
import { RUNNER_SLED_MODELS } from "./RUNNER_SLED_MODELS";
import { RUNNER_SLED_REFERENCE } from "./RUNNER_SLED_REFERENCE";
import { RUNNER_SLED_UNITS } from "./RUNNER_SLED_UNITS";
import { declareRunnerSled } from "./declareRunnerSled";

type Dimension = AutoMovieArchetypeRunnerSled.Dimension;

/** Declare a steel-runner sled. */
export function createRunnerSledArchetype(
  params: AutoMovieArchetypeRunnerSled.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeRunnerSled.Affordance,
  Dimension
> {
  const models = RUNNER_SLED_MODELS;
  return declareRunnerSled(
    withReference<Dimension>(
      {
        family: "runnerSled",
        units: RUNNER_SLED_UNITS,
        seed,
        fixed: params,
        limits: {
          ...authoredLimits<Dimension>(RUNNER_SLED_UNITS, {
            barDepth: "The steering bar has a depth.",
            deckThickness: "The deck is a board.",
            inset: "The runners stand in from the deck's sides.",
            kneeLength: "Each knee has a length.",
            nose: "The runners curl up ahead of the deck.",
            runnerWidth: "A runner has a width.",
            runnerHeight: "A runner has a height.",
            seat: "The rider's hips lie ahead of the deck's rear edge.",
          }),
          steer: angleLimit(1, 30, "The steering bar turns about its middle."),
        },
        constraints: [
          {
            terms: { height: 1, deckThickness: -1, runnerHeight: -1 },
            minimum: 0.01,
            reason: "The knees stand between the runners and the deck.",
          },
          {
            terms: { width: 1, inset: -2, runnerWidth: -1 },
            minimum: 0,
            reason: "The two runners stand apart under the deck.",
          },
          {
            terms: { inset: 1, runnerWidth: -0.5 },
            minimum: 0,
            reason: "Each runner lies under the deck.",
          },
          {
            terms: { nose: 1, barDepth: -1 },
            minimum: 0,
            reason: "The steering bar lies ahead of the deck.",
          },
          {
            terms: { kneeInset: 1, kneeLength: -0.5 },
            minimum: 0,
            reason: "The end knees stand on the runners.",
          },
          {
            terms: { length: 0.5, nose: -0.5, kneeInset: -1, kneeLength: -1 },
            minimum: 0,
            reason: "The three knees of a runner stand apart.",
          },
          {
            terms: { length: 1, nose: -1, seat: -1 },
            minimum: 0,
            reason: "The rider sits on the deck.",
          },
        ],
        choices: {
          model: {
            value: params.model,
            options: {
              flexibleFlyer54: { figures: models.flexibleFlyer54 },
              flexibleFlyer48: { figures: models.flexibleFlyer48 },
              flexibleFlyer60: { figures: models.flexibleFlyer60 },
              specimen: {
                limits: authoredLimits<Dimension>(RUNNER_SLED_UNITS, {
                  length: "The author's sled has a length.",
                  width: "The author's sled has a width.",
                  height: "The author's sled has a height.",
                  mass: "The author's sled has a weight.",
                }),
              },
            },
          },
        },
      },
      RUNNER_SLED_REFERENCE,
    ),
    params,
  );
}
