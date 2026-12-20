import { AutoMovieGeometryFilmToleranceOperations } from "@automovie/geometry";

import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanSurfaceTasks } from "../../../templates/everyday/tasks/AutoMovieMotionHumanSurfaceTasks";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";

/**
 * A hand wiping a counter stays on its top from the first stroke to the last,
 * with both feet planted.
 */
export function surfaceFeatures(): readonly IMotionFeatureCase[] {
  const stroking: IMotionFeatureCase.Span = {
    type: "between",
    from: "strokeStart",
    to: "strokeEnd",
  };
  return [
    {
      name: "surface-wipe-counter",
      performers: [{ subject: "a", body: "m-average" }],
      composition: AutoMovieMotionHumanChain.subject("a").play({
        name: "wipe",
        template: AutoMovieMotionHumanSurfaceTasks.wipe,
        params: {
          on: {
            kind: "point",
            at: { x: -0.15, y: COUNTER, z: 0.4 },
            frame: "world",
          },
          count: 3,
        },
      }).node,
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
