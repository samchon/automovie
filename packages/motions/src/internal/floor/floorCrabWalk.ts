import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanCrabWalk,
  IAutoMovieMotionHumanPreparedCuts,
} from "@automovie/interface";

import { AutoMovieMotionHumanBase } from "../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanCut } from "../../primitives/human/authoring/timing/AutoMovieMotionHumanCut";
import { compileFloorCrabWalk } from "./compileFloorCrabWalk";

/**
 * Walk chest-up on the hands and feet to a place on the floor.
 */
export function floorCrabWalk(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanCrabWalk.IParams>,
): ReturnType<typeof compileFloorCrabWalk> {
  const figures: IAutoMovieMotionHumanBase.ICrab = AutoMovieMotionHumanBase.crab();
  return compileFloorCrabWalk(
    context,
    {
      props: context.params,
      timing: {
        settle: {
          type: "range",
          range: {
            key: "crabWalk.settle",
            novice: figures.SETTLE,
            elite: figures.SETTLE,
            unit: "s",
            source: {
              type: "provisional",
              missing: "timing of the shift onto the four support points",
            },
            axis: "timing",
            scatter: [0.12, 0.05],
          },
        },
        cycle: {
          key: "crabWalk.cycle",
          novice: figures.CYCLE,
          elite: figures.CYCLE,
          unit: "s",
          source: {
            type: "provisional",
            missing: "stride periods during chest-up crawling",
          },
          axis: "timing",
          scatter: [0.12, 0.05],
        },
      },
    },
    {
      get interrupts(): IAutoMovieMotionHumanPreparedCuts {
        return {
          getUp: [
            {
              window: { start: "settled", end: 1 },
              kind: "inertialize",
              entry: 0,
              blend: AutoMovieMotionHumanCut.blend("deliberate"),
            },
          ],
        };
      },
    },
  );
}
