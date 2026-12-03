import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
} from "@automovie/interface";

import { mapHumanActionPlan } from "../../compose/prepared/mapHumanActionPlan";
import {
  measureWardrobeFoot,
  wardrobeFoot,
} from "../../dressing/internal/wardrobeFoot";
import { wardrobeHands } from "../../dressing/internal/wardrobeHands";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import type {
  HumanThreadInput,
  IHumanThreadMeasure,
} from "./prepareHumanReachThread";

/** Measure the admitted seated exchange on its natural clock. */
export function measureHumanReachFootwear(
  context: IAutoMovieMotionHumanActionContext,
  props: HumanThreadInput,
): IHumanThreadMeasure {
  return measureWardrobeFoot(...footwear(context, props));
}

/**
 * Place the seated footwear planner's stop intervals on the caller's clock.
 *
 * Source: packages/motions/src/dressing/internal/wardrobeFoot.ts and
 * wardrobeFootPassage.ts at eb9a001caed3a263b994c92a27c0cd49d8ac988f.
 * Fit the hand on the placed support clock, retaining the stop at the opening
 * and clear at the custody transfer.
 */
export function prepareHumanReachFootwear(
  context: IAutoMovieMotionHumanActionContext,
  props: HumanThreadInput,
  clock: IHumanThreadMeasure,
): IAutoMovieMotionHumanActionPlan {
  if (clock.clear >= clock.end)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "times",
      value: clock.clear,
      reason: "the raised foot still needs time to lower after the passage",
      fix: "place clear before the end of the action",
    });
  const plan: IAutoMovieMotionHumanActionPlan = wardrobeFoot(
    ...footwear(context, props),
    clock,
  );
  return mapHumanActionPlan(plan, (plan) => ({
    ...plan,
    events: plan.events.map((key) => {
      switch (key.name) {
        case "footwearOpening":
          return { ...key, name: "opening" };
        case "footwearClear":
        case "footwearWorn":
          return { ...key, name: "clear" };
        default:
          return key;
      }
    }),
  }));
}

/** Admit the opening and handle names and bind the working limbs. */
function footwear(
  context: IAutoMovieMotionHumanActionContext,
  props: HumanThreadInput,
): Parameters<typeof measureWardrobeFoot> {
  const side: AutoMovieHumanSide = props.limb === "leftLeg" ? "left" : "right";
  const hand: AutoMovieHumanSide =
    props.held?.hand ?? (side === "left" ? "right" : "left");
  const off: boolean = props.direction === "off";
  if (
    props.opening !== "opening" ||
    (props.held !== undefined && (off || props.held.site !== "hold"))
  )
    throw wardrobeHands.refusal(
      "opening",
      props.held?.site ?? props.opening,
      off
        ? "use the opening and let removal select its heel-counter grip"
        : "use the staged footwear's opening and hold sites",
    );
  return [{ ...context, params: { prop: props.garment } }, side, hand, off];
}
