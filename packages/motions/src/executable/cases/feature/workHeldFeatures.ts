import { AutoMovieArchetypeFireExtinguisher } from "@automovie/archetypes";
import { AutoMovieGeometryFilmToleranceOperations, AutoMovieGeometryQuaternion } from "@automovie/geometry";

import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanObject } from "../../../primitives/human/perform/AutoMovieMotionHumanObject";
import { AutoMovieMotionHumanHandling } from "../../../templates/interaction/handling/AutoMovieMotionHumanHandling";
import { AutoMovieMotionHumanHeldTool } from "../../../templates/interaction/handling/AutoMovieMotionHumanHeldTool";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";

/**
 * A held tool's spring lever is squeezed to its travel by the thumb and let go,
 * the lever's end moving with the joint and coming back.
 */
export function workHeldFeatures(): readonly IMotionFeatureCase[] {
  return [squeezed()];
}

/** An extinguisher taken up by its carrying handle. */
function squeezed(): IMotionFeatureCase {
  const extinguisher = AutoMovieMotionHumanObject.prop({
    id: "extinguisher",
    location: { file: "packages/motions/src/executable/cases/feature/workHeldFeatures.ts", line: 22, column: 5 },
    subject: AutoMovieArchetypeFireExtinguisher.create({
      location: { file: "packages/motions/src/executable/cases/feature/workHeldFeatures.ts", line: 23, column: 49 },
    }),
    frame: { position: { x: -0.25, y: 0.55, z: 0.3 }, rotation: AutoMovieGeometryQuaternion.identity() },
  });
  const at = (event: string): IMotionFeatureCase.IEvent => ({
    type: "event",
    subject: "a",
    event,
    action: "workHeld",
  });
  const lever = {
    type: "site",
    prop: "extinguisher",
    site: "leverTip",
  } as const;
  return {
    name: "handling-work-held-lever",
    location: { file: "packages/motions/src/executable/cases/feature/workHeldFeatures.ts", line: 39, column: 5 },
    performers: [{ subject: "a", body: "m-average" }],
    props: [extinguisher],
    composition: AutoMovieMotionHumanChain.subject("a")
      .play({
        id: "pickUp",
        location: { file: "packages/motions/src/executable/cases/feature/workHeldFeatures.ts", line: 45, column: 9 },
        ...AutoMovieMotionHumanHandling.pickUp({
          prop: "extinguisher",
          handle: "handle",
          hand: "right",
          lift: 0.1,
          reach: 0.45,
          gripClosed: 0.12,
          liftOff: 0.25,
          lifted: 0.3,
          carry: {
            type: "world",
            transform: {
              position: { x: -0.25, y: 1.05, z: 0.3 },
              rotation: AutoMovieGeometryQuaternion.identity(),
            },
          },
        }),
      })
      .play({
        id: "workHeld",
        location: { file: "packages/motions/src/executable/cases/feature/workHeldFeatures.ts", line: 50, column: 9 },
        ...AutoMovieMotionHumanHeldTool.workHeld({
          tool: "extinguisher",
          side: "right",
          by: { digit: "thumb", site: "leverTip" },
          squeeze: 0.3,
          dwell: 0.5,
          release: 0.3,
        }),
      }),
    promises: [
      {
        type: "travel",
        point: lever,
        from: at("squeeze"),
        to: at("actuated"),
        measure: "distance",
        minimum: AutoMovieGeometryFilmToleranceOperations.FILM_SITE,
      },
      {
        type: "travel",
        point: lever,
        from: at("squeeze"),
        to: { type: "film", bound: "end" },
        measure: "distance",
        maximum: AutoMovieGeometryFilmToleranceOperations.FILM_SITE,
      },
    ],
  };
}
