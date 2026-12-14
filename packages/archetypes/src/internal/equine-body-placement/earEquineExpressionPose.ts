import {
  AutoMovieCoreMath,
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieQuaternion,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { UP } from "../world-axes/UP";
import type { IEquineExpressionPoseEar } from "./IEquineExpressionPoseEar";

/**
 * Turn an ear bone about its root toward its carriage, carried into the
 * current head's frame, by the channel's share of the shortest turn.
 * @param frame The ear bone's current frame, at its root with its local Y
 * along the ear.
 * @param channel The ear's channel, or undefined when it is not driven.
 * @param sign +1 for the left ear, -1 for the right, mirroring the
 * carriage's lateral component.
 * @param head The head's turn from its rest.
 * @returns The turned frame; the same frame when the channel is not driven.
 */
export function earEquineExpressionPose(
  frame: IAutoMovieTransform,
  channel: IEquineExpressionPoseEar | undefined,
  sign: number,
  head: IAutoMovieQuaternion,
): IAutoMovieTransform {
  if (channel === undefined || channel.share <= 0) return frame;
  const now: IAutoMovieVector3 = AutoMovieCoreQuaternion.rotateVector(
    frame.rotation,
    UP,
  );
  const wanted: IAutoMovieVector3 = AutoMovieCoreQuaternion.rotateVector(
    head,
    AutoMovieCoreVector3.normalize({
      x: sign * channel.direction.x,
      y: channel.direction.y,
      z: channel.direction.z,
    }),
  );
  return {
    ...frame,
    rotation: AutoMovieCoreQuaternion.normalize(
      AutoMovieCoreQuaternion.multiply(
        AutoMovieCoreQuaternion.prepareSlerp(
          AutoMovieCoreQuaternion.identity(),
          AutoMovieCoreMath.rotationBetween(now, wanted),
        )(channel.share),
        frame.rotation,
      ),
    ),
  };
}
