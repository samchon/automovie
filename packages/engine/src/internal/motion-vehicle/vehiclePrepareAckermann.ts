import type { IAutoMovieMotionVehicle } from "@automovie/interface";

import { readAckermannSteer } from "./readAckermannSteer";
import { shortRadiusReason } from "./shortRadiusReason";

/**
 * Steer a four-wheeled vehicle's front wheels so its trajectory point follows a
 * path of the given curvature at low speed, with no tyre slip.
 */
export function vehiclePrepareAckermann(
  props: Pick<
    IAutoMovieMotionVehicle.IAckermann,
    "wheelbase" | "track" | "rear"
  >,
): (
  path: Pick<IAutoMovieMotionVehicle.IAckermann, "curvature" | "reverse">,
) => IAutoMovieMotionVehicle.ISuccess | IAutoMovieMotionVehicle.IFailure {
  const { wheelbase, rear } = props;
  const halfTrack: number = props.track / 2;
  return ({
    curvature,
    reverse,
  }: Pick<
    IAutoMovieMotionVehicle.IAckermann,
    "curvature" | "reverse"
  >): IAutoMovieMotionVehicle.ISuccess | IAutoMovieMotionVehicle.IFailure => {
    const turn: number = reverse === true ? -curvature : curvature;
    const bend: number = Math.abs(turn);
    const offset: number = rear * bend;
    if (offset > 1)
      return {
        success: false,
        reason: shortRadiusReason(rear, bend),
      };
    // The rear axle's radius times |κ|, formed as a product of factors so it
    // keeps its digits near a straight.
    const adjacent: number = Math.sqrt((1 - offset) * (1 + offset));
    return {
      success: true,
      value: readAckermannSteer(wheelbase, halfTrack, turn, bend, adjacent),
    };
  };
}
