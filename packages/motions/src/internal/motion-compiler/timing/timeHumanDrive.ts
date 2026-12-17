import {
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanGripSwing,
  IAutoMovieMotionHumanPartGripDrive,
  IAutoMovieMotionHumanVariation,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { articulation } from "../../grip/articulation";
import { mechanismAmount } from "../../grip/mechanismAmount";
import { mechanismOf } from "../../grip/mechanismOf";
import { readSwingLine } from "../../grip/readSwingLine";
import type { IDriven } from "../../grip/IDriven";
import { refuseHumanMotion } from "../../human-refusal-diagnostics/refuseHumanMotion";
import { readHumanNumericDefault } from "../../reach-placement/readHumanNumericDefault";
import { prepareReferenceFrameAt } from "../../reference-frames/prepareReferenceFrameAt";
import { settleHumanNumber } from "../../seeded-variation/settleHumanNumber";
import type { IHumanOperationTiming } from "./IHumanOperationTiming";
import { timeHingeForce } from "./timeHingeForce";

/**
 * Time a hand's work on a mechanism, from `drive` to `driven`.
 *
 * A stated pace sets the seconds from the amount, and the mechanism's default
 * does without one. A loaded hinge takes longer when the hand's force needs it.
 */
export function timeHumanDrive(
  context: IAutoMovieMotionHumanActionContext,
  axis: string,
  props: IAutoMovieMotionHumanPartGripDrive["props"],
): IAutoMovieResult<IHumanOperationTiming, IAutoMovieMotionError, null> {
  const { mechanism, speed } = props;
  const load: IAutoMovieMotionHumanGripSwing["load"] =
    mechanism.type === "swing" ? mechanism.load : undefined;
  if (speed === undefined && load === undefined)
    return lasting(
      readHumanNumericDefault(context, mechanismOf(mechanism.type).duration).value,
    );
  const driven: ReturnType<typeof articulation> = articulation(context, props);
  if (!driven.success) return driven;
  const measured: ReturnType<typeof mechanismAmount> = mechanismAmount(
    context,
    props,
    driven.value,
    0,
  );
  if (!measured.success) return measured;
  const amount: number = measured.value.amount;
  const lever: ReturnType<typeof radius> =
    mechanism.type === "swing"
      ? radius(mechanism, driven.value)
      : { success: true, value: 0 };
  if (!lever.success) return lever;
  let seconds: number;
  let uses: readonly IAutoMovieMotionHumanVariation.IUse[] = [];
  if (speed === undefined)
    seconds = readHumanNumericDefault(context, mechanismOf(mechanism.type).duration).value;
  else {
    const pace: ReturnType<typeof settleHumanNumber> = settleHumanNumber(
      context,
      `${axis}.speed`,
      speed,
    );
    if (!pace.success) return pace;
    if (!(pace.value.value > 0))
      return refuseHumanMotion({
        performer: context.subject,
        kind: "parameter",
        axis: `${axis}.speed`,
        value: pace.value.value,
        reason: "a mechanism driven at no speed never arrives",
        fix: "give a positive pace",
      }, context.offset);
    const travel: number =
      mechanism.type === "swing"
        ? amount * AutoMovieCoreQuaternion.DEG2RAD * lever.value
        : amount;
    seconds = Math.abs(travel) / pace.value.value;
    uses = pace.value.uses;
  }
  if (load === undefined) return lasting(seconds, uses);
  const forced: ReturnType<typeof timeHingeForce> = timeHingeForce(
    amount,
    load,
    lever.value,
    context.offset,
  );
  return forced.success
    ? lasting(Math.max(seconds, forced.value), uses)
    : forced;

  /** The hand's distance from the hinge line. */
  function radius(
    swing: IAutoMovieMotionHumanGripSwing,
    part: IDriven | undefined,
  ): IAutoMovieResult<number, IAutoMovieMotionError, null> {
    type IPlaced = ReturnType<ReturnType<typeof prepareReferenceFrameAt>>;
    const hand: IPlaced = prepareReferenceFrameAt(context, {
      target: props.target,
    })(0);
    if (!hand.success) return hand;
    const line: ReturnType<typeof readSwingLine> =
      readSwingLine(context, swing, part, 0);
    if (!line.success) return line;
    const out: IAutoMovieVector3 = AutoMovieCoreVector3.subtract(
      hand.value.position,
      line.value.point,
    );
    return {
      success: true,
      value: AutoMovieCoreVector3.length(
        AutoMovieCoreVector3.cross(line.value.axis, out),
      ),
    };
  }
}

function lasting(
  seconds: number,
  uses: readonly IAutoMovieMotionHumanVariation.IUse[] = [],
): IAutoMovieResult<IHumanOperationTiming, IAutoMovieMotionError, null> {
  return {
    success: true,
    value: {
      seconds,
      events: [
        { name: "drive", time: 0 },
        { name: "driven", time: seconds },
      ],
      uses,
    },
  };
}
