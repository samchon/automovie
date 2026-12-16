import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieResult,
} from "@automovie/interface";

import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanCustody,
} from "../../primitives/human/authoring/index";
import type { AutoMovieMotionHumanCarrying } from "../../templates/interaction/carrying/AutoMovieMotionHumanCarrying";
import { admitHumanEntryBase } from "../action-entry/admitHumanEntryBase";
import { admitHumanEntryPlanted } from "../action-entry/admitHumanEntryPlanted";
import { readHumanPropBinding } from "../human-performance-reading/readHumanPropBinding";
import { prepareSharedCarry } from "../motion-compiler/composition/prepareSharedCarry";
import { INTERRUPTS } from "./INTERRUPTS";
import type { Instant } from "./Instant";
import { WORLD } from "./WORLD";
import { locomoteSharedCarry } from "./locomoteSharedCarry";

/**
 * Walk with a box or serve a level tray already in both hands.
 */
export function carryingCarry(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanCarrying.IParams>,
): IAutoMovieResult<IAutoMovieMotionHumanPrepared, IAutoMovieMotionError, IAutoMovieMotionHumanPrepared | null> {
  const { type, prop, leftSite, rightSite, to, arrival, speed }: AutoMovieMotionHumanCarrying.IParams =
    context.params;
  const entered: ReturnType<typeof admitHumanEntryBase> = admitHumanEntryBase(
    context,
    ["standing"],
  );
  if (!entered.success) return entered;
  const planted: ReturnType<typeof admitHumanEntryPlanted> = admitHumanEntryPlanted(
    context,
  );
  if (!planted.success) return planted;
  const bound: ReturnType<typeof readHumanPropBinding> = readHumanPropBinding(
    context,
    prop,
  );
  if (!bound.success) return bound;
  return locomoteSharedCarry(context, {
    mode: "walk",
    path: [to],
    ...(speed === undefined ? {} : { speed }),
  }, (
    base: IAutoMovieMotionHumanPreparedPart,
    phases: IAutoMovieMotionHumanPhases<Instant>,
  ): ReturnType<typeof AutoMovieMotionHumanAuthoring.prepareResult> => {
    const shareProps: Parameters<typeof AutoMovieMotionHumanCustody.share<Instant>>[1] = {
      phases,
      prop,
      frame: WORLD,
      holders: [
        { side: "left", site: leftSite },
        { side: "right", site: rightSite },
      ],
      path: [
        {
          time: "start",
          pose: bound.value.frame(context.entry.time),
        },
        { time: "end", pose: arrival },
      ],
      orientation: type === "tray" ? "upright" : "hand",
      recourse: [],
    };
    return prepareSharedCarry(context, base, shareProps, arrival, INTERRUPTS);
  });
}
