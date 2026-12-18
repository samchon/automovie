import type {
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanPartTravel,
  IAutoMovieMotionHumanTimedOperation,
  IAutoMovieMotionHumanWalkParams,
} from "@automovie/interface";

import { AutoMovieMotionHumanBase } from "../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import { declareTimedTravel } from "./declareTimedTravel";
import { floorPoint } from "./floorPoint";

/** Declare a walk or run to a floor point on a clock as long as it takes. */
export function declareWalk(
  props: Omit<IAutoMovieMotionHumanWalkParams, "pace"> &
    Pick<IAutoMovieMotionHumanBase.IRoute, "pace" | "gait" | "within">,
): IAutoMovieMotionHumanTimedOperation<
  "travel",
  IAutoMovieMotionHumanPartTravel<"start" | "end">
> {
  const {
    to,
    via,
    face,
    limp,
    width,
    unevenness,
    gait,
    ...route
  }: typeof props = props;
  return declareTimedTravel(
    AutoMovieMotionHumanBase.travel({
      ...route,
      target: floorPoint(to),
      arrivalFacing: face === undefined ? "path" : { type: "yaw", yaw: face },
      via: via?.map(floorPoint),
      gait: {
        ...gait,
        ...(limp === undefined ? {} : { limp }),
        ...(width === undefined ? {} : { width }),
        ...(unevenness === undefined ? {} : { unevenness }),
      },
      start: "start",
      end: "end",
    }),
  );
}
