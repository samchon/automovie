import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanCrabWalk,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../primitives/human/authoring/pose/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanCut } from "../../primitives/human/authoring/timing/AutoMovieMotionHumanCut";
import { prepareHumanBaseOnly } from "../part-composition/prepareHumanBaseOnly";

/**
 * Walk chest-up on the hands and feet to a place on the floor.
 */
export function floorCrabWalk(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanCrabWalk.IParams>,
): ReturnType<typeof AutoMovieMotionHumanAuthoring.prepareResult> {
  const figures: IAutoMovieMotionHumanBase.ICrab = AutoMovieMotionHumanBase.crab();
  const crawl: ReturnType<typeof AutoMovieMotionHumanBase.prepareCrabWalk> =
    AutoMovieMotionHumanBase.prepareCrabWalk(context, context.params, {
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
    });
  if (!crawl.success) return crawl;
  const { phases, base }: IAutoMovieMotionHumanBase.IPreparedCrabWalk = crawl.value;
  return prepareHumanBaseOnly(context, {
    clocks: [phases],
    parts: [{ ...crawl, value: base }],
    interrupts: {
      getUp: [
        {
          window: { start: "settled", end: 1 },
          kind: "inertialize",
          entry: 0,
          blend: AutoMovieMotionHumanCut.blend("deliberate"),
        },
      ],
    },
  });
}
