import { AutoMovieGeometryFilmToleranceOperations } from "@automovie/geometry";

import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanEveryday } from "../../../templates/everyday/tasks/AutoMovieMotionHumanEveryday";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import type { IMotionFeaturePromise } from "./IMotionFeaturePromise";

/**
 * Stance tasks with no prop: shifting the weight sideways moves the hips by the
 * distance asked with both feet planted and returns them when asked, and a head
 * tilt keeps its order of strokes.
 */
export function everydayFeatures(): readonly IMotionFeatureCase[] {
  return [
    ...(
      [
        ["left", 0.1],
        ["right", -0.1],
      ] as const
    ).flatMap(([side, by]): IMotionFeatureCase[] =>
      [false, true].map(
        (returns): IMotionFeatureCase => ({
          name: `everyday-shift-weight-${side}${returns ? "-and-return" : ""}`,
          location: { file: "packages/motions/src/executable/cases/feature/everydayFeatures.ts", line: 24, column: 11 },
          performers: [PERFORMER],
          composition: AutoMovieMotionHumanChain.subject("a").play({
            id: "shift",
            location: { file: "packages/motions/src/executable/cases/feature/everydayFeatures.ts", line: 28, column: 13 },
            ...AutoMovieMotionHumanEveryday.shiftStandingWeight(returns
              ? { by, duration: 0.8, hold: 0.5, returnDuration: 0.8 }
              : { by, duration: 0.8, hold: 0.5 }),
          }),
          promises: [
            {
              type: "order",
              instants: returns
                ? [at("shifted"), at("release"), at("returned")]
                : [{ type: "film", bound: "start" }, at("shifted")],
            },
            {
              // The hips move across the floor by the distance asked.
              type: "travel",
              point: { type: "joint", bone: "hips" },
              from: { type: "film", bound: "start" },
              to: at("shifted"),
              measure: "floor",
              minimum: Math.abs(by) - AutoMovieGeometryFilmToleranceOperations.FILM_SITE,
              maximum: Math.abs(by) + AutoMovieGeometryFilmToleranceOperations.FILM_SITE,
            },
            ...(["leftFoot", "rightFoot"] as const).map(
              (part): IMotionFeaturePromise => ({
                type: "contact",
                part,
                kind: "plant",
                open: true,
                during: { type: "at", instants: [at("shifted")] },
              }),
            ),
            { type: "end", base: "standing" },
          ],
        }),
      ),
    ),
    ...([-15, 15] as const).map(
      (degrees): IMotionFeatureCase => ({
        name: `everyday-head-tilt-${degrees < 0 ? "left" : "right"}`,
        location: { file: "packages/motions/src/executable/cases/feature/everydayFeatures.ts", line: 67, column: 9 },
        performers: [PERFORMER],
        composition: AutoMovieMotionHumanChain.subject("a").play({
          id: "tilt",
          location: { file: "packages/motions/src/executable/cases/feature/everydayFeatures.ts", line: 71, column: 11 },
          ...AutoMovieMotionHumanEveryday.headTilt({ degrees, duration: 1.2 }),
        }),
        promises: [
          {
            type: "order",
            instants: [
              at("ready", "tilt"),
              at("strokeStart", "tilt"),
              at("stroke", "tilt"),
              at("relax", "tilt"),
            ],
          },
          { type: "end", base: "standing" },
        ],
      }),
    ),
  ];
}

/** An event of the performer's action. */
function at(event: string, action: string = "shift"): IMotionFeatureCase.IEvent {
  return { type: "event", subject: "a", event, action };
}

const PERFORMER: IMotionFeatureCase.IPerformer = {
  subject: "a",
  body: "m-average",
};
