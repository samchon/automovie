import { AutoMovieCoreVector3 } from "@automovie/core";
import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPartReachPoint,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { withContactWarnings } from "../../partner-contact/withContactWarnings";
import { measureHumanReachMargin } from "../../reach-placement/measureHumanReachMargin";
import { readHumanNumericDefault } from "../../reach-placement/readHumanNumericDefault";
import { prepareReferenceFrameAt } from "../../reference-frames/prepareReferenceFrameAt";
import { varyTransport as varyHumanTransport } from "../variation/varyTransport";
import type { IHumanOperationTiming } from "./IHumanOperationTiming";
import type { IMotionSpan } from "./IMotionSpan";
import { timeHumanInstants } from "./timeHumanInstants";

/** Time a point by the way the wrist goes to the target's line at arm's length. */
export function timeHumanPoint(
  context: IAutoMovieMotionHumanActionContext,
  axis: string,
  { side, target, times }: IAutoMovieMotionHumanPartReachPoint["props"],
): IAutoMovieResult<IHumanOperationTiming, IAutoMovieMotionError, null> {
  type IPlaced = ReturnType<ReturnType<typeof prepareReferenceFrameAt>>;
  const aimed: IPlaced = prepareReferenceFrameAt(context, { target })(0);
  if (!aimed.success) return aimed;
  const shoulder: IPlaced = link("UpperArm");
  if (!shoulder.success) return withContactWarnings(shoulder, aimed);
  const hand: IPlaced = link("Hand");
  if (!hand.success) return withContactWarnings(hand, aimed, shoulder);
  const { upperArm, forearm } = context.body.measure;
  const wrist: IAutoMovieVector3 = AutoMovieCoreVector3.add(
    shoulder.value.position,
    AutoMovieCoreVector3.scale(
      AutoMovieCoreVector3.normalize(
        AutoMovieCoreVector3.subtract(
          aimed.value.position,
          shoulder.value.position,
        ),
      ),
      measureHumanReachMargin(
        {
          type: "bend",
          least: readHumanNumericDefault(context, "reach.margin").value,
        },
        upperArm,
        forearm,
      ),
    ),
  );
  const timed: ReturnType<typeof varyHumanTransport> = varyHumanTransport(
    context,
    {
      distance: AutoMovieCoreVector3.distance(hand.value.position, wrist),
      target: 0,
    },
  );
  if (!timed.success)
    return withContactWarnings(timed, aimed, shoulder, hand);
  const { duration: seconds, uses } = timed.value;
  const spans: readonly IMotionSpan[] = [
    { from: "start", to: times.point, seconds },
    ...(times.relax === undefined
      ? []
      : [{ from: times.point, to: times.relax, seconds }]),
  ];
  return withContactWarnings(
    timeHumanInstants(context, `${axis}.times`, "start", [{ spans, uses }]),
    aimed,
    shoulder,
    hand,
    timed,
  );

  function link(segment: "UpperArm" | "Hand"): IPlaced {
    return prepareReferenceFrameAt(context, {
      target: { type: "link", link: `${side}${segment}` },
    })(0);
  }
}
