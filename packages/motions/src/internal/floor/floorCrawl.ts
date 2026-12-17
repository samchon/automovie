import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanCrawl,
  IAutoMovieMotionHumanPartCrawl,
} from "@automovie/interface";

import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { AutoMovieMotionHumanBase } from "../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import { declareEverydayBalance } from "../everyday/declareEverydayBalance";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";

type Phase = "settling" | "down";

/** Gets down onto the crawling limbs and crawls the counted cycles. */
export function floorCrawl(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanCrawl.IParams>,
  kind: IAutoMovieMotionHumanCrawl.Kind = context.params.kind ?? "knees",
): ReturnType<typeof prepare> {
  const { count, manner, balance }: IAutoMovieMotionHumanCrawl.IParams =
    context.params;
  const crawl: IAutoMovieMotionHumanPartCrawl<"start" | "down" | "end"> =
    AutoMovieMotionHumanBase.crawl({
      kind,
      count,
      start: "start",
      settled: "down",
      end: "end",
    });
  return prepare(context, {
    timing: {
      phases: [
        {
          name: "settling",
          length: { type: "operation", operation: crawl, end: "settled" },
          event: false,
        },
        {
          name: "down",
          length: { type: "operation", operation: crawl, start: "settled" },
        },
      ],
      manner,
    },
    operands: [crawl],
    groups: [
      declareEverydayBalance<Phase | "start" | "end">(balance, {
        by: "hips",
        start: "down",
        end: "end",
      }),
    ],
    ...(kind === "inchworm" ? {} : { decisive: "down" }),
  });
}

const prepare: ReturnType<typeof prepareBuiltinMotion<Phase>> =
  prepareBuiltinMotion(() =>
    AutoMovieMotionCompiler.human<Phase>({
      type: "human",
      timing: { type: "input" },
      base: { type: "input", operation: "crawl", index: 0 },
      parts: [{ type: "inputs", index: 0 }],
      policy: {},
    }));
