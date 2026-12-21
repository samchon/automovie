import { AutoMovieGeometryFilmToleranceOperations, AutoMovieGeometryQuaternion } from "@automovie/geometry";

import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanSurfaceTasks } from "../../../templates/everyday/tasks/AutoMovieMotionHumanSurfaceTasks";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";

interface ISurfaceStage {
  wipe?: Pick<
    AutoMovieMotionHumanSurfaceTasks.IWipe,
    "radius" | "speed" | "approachSeconds" | "recoverSeconds"
  >;
}

/**
 * A hand wiping a counter stays on its top from the first stroke to the last,
 * with both feet planted.
 */
export function surfaceFeatures(stage: ISurfaceStage = {}): readonly IMotionFeatureCase[] {
  const stroking: IMotionFeatureCase.Span = {
    type: "between",
    from: "strokeStart",
    to: "strokeEnd",
  };
  return [
    {
      name: "surface-wipe-counter",
      location: { file: "packages/motions/src/executable/cases/feature/surfaceFeatures.ts", line: 20, column: 7 },
      performers: [{ subject: "a", body: "m-average" }],
      get composition() {
        const wipe: NonNullable<ISurfaceStage["wipe"]> = stage.wipe ?? DEFAULT_WIPE;
        return AutoMovieMotionHumanChain.subject("a").play({
          id: "wipe",
          location: { file: "packages/motions/src/executable/cases/feature/surfaceFeatures.ts", line: 24, column: 9 },
          ...AutoMovieMotionHumanSurfaceTasks.wipe({
            ...wipe,
            hand: "right",
            on: {
              type: "world",
              transform: {
                position: { x: -0.15, y: COUNTER, z: 0.4 },
                rotation: AutoMovieGeometryQuaternion.identity(),
              },
            },
            count: 3,
          }),
        });
      },
      promises: [
        { type: "order", instants: ["strokeStart", "strokeEnd"] },
        {
          type: "height",
          bones: ["rightHand"],
          during: stroking,
          minimum: COUNTER - AutoMovieGeometryFilmToleranceOperations.FILM_SITE,
          maximum: COUNTER + AutoMovieGeometryFilmToleranceOperations.FILM_SITE,
        },
        ...(["leftFoot", "rightFoot"] as const).map((part) => ({
          type: "contact" as const,
          part,
          kind: "plant" as const,
          open: true,
          during: stroking,
        })),
      ],
    },
  ];
}

/** The counter's top, metres. */
const COUNTER: number = 0.87;

/** Synthetic authored circular wipe inputs over the counter patch. */
const DEFAULT_WIPE: NonNullable<ISurfaceStage["wipe"]> = {
  radius: 0.08,
  speed: 0.4,
  approachSeconds: 0.5,
  recoverSeconds: 0.5,
};
