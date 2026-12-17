import { AutoMovieCoreGravity } from "@automovie/core";
import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanCoupled,
  IAutoMovieMotionHumanStep,
  IAutoMovieResult,
} from "@automovie/interface";

import { prepareHumanPart } from "../action-preparation/prepareHumanPart";
import { readHumanPerformerBinding } from "../human-performance-reading/readHumanPerformerBinding";
import { walkWalking } from "../locomotion/walkWalking";
import { LONGEST } from "../walk-footprints/plan-human-walk/LONGEST";
import { SWING } from "../walk-footprints/plan-human-walk/SWING";
import { SUPPORT_WALK_SPEED } from "./SUPPORT_WALK_SPEED";

/** Keep all three routes on the natural cadence of the shortest feasible stride. */
export function supportWalkCadence(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanCoupled.ISupportWalk>,
  duration: number,
): IAutoMovieResult<Pick<IAutoMovieMotionHumanStep.IMeasureLocomote, "stride" | "entrain" | "lead">, IAutoMovieMotionError, null> {
  const params = context.params as IAutoMovieMotionHumanCoupled.ISupportedWalk | IAutoMovieMotionHumanCoupled.ISupportingWalk;
  const subjects = "of" in params
    ? [params.of, params.beside]
    : [params.helper, params.second];
  const own = context.body.measure.hipHeight;
  const hips: number[] = [own];
  for (const subject of subjects) {
    const person = readHumanPerformerBinding(context, subject);
    if (!person.success) return person;
    hips.push(person.value.body.measure.hipHeight);
  }
  const distance: number = SUPPORT_WALK_SPEED * duration;
  function nominal(hip: number): number {
    const froude = SUPPORT_WALK_SPEED ** 2 /
      (AutoMovieCoreGravity.STANDARD *
      hip);
    return hip * walkWalking(froude).step(froude);
  }
  const count = Math.max(1, ...hips.map((hip) =>
    Math.max(Math.round(distance / nominal(hip)), Math.ceil(distance / (LONGEST * hip)))));
  const period = duration / count;
  const events = Array.from({ length: count + 1 }, (_, index) => {
    const side = index % 2 === 0 ? "right" : "left";
    const n = Math.floor(index / 2) + 1;
    return [
      { name: `${side}ToeOff${n}`, time: index * period },
      { name: `${side}HeelStrike${n}`, time: (index + SWING) * period },
    ];
  }).flat();
  return {
    success: true,
    value: {
      stride: distance / (count * nominal(own)),
      // As in the individual walk, the right foot leads from a level stance.
      lead: "right",
      entrain: prepareHumanPart({ events }),
    },
  };
}
