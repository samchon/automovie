import {
  AutoMovieEngineMath,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieModelPart,
  IAutoMovieQuaternion,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { UP } from "../world-axes/UP";
import type { IEquineExpressionPoseEar } from "./IEquineExpressionPoseEar";
import { aboutEquineExpressionPose } from "./aboutEquineExpressionPose";
import { startEquineExpressionPose } from "./startEquineExpressionPose";

/**
 * Turn an ear about its root toward its carriage, carried into the current
 * head's frame, by the channel's share of the shortest turn.
 * @param part The ear part.
 * @param frame The ear's current frame.
 * @param channel The ear's channel, or undefined when it is not driven.
 * @param sign +1 for the left ear, -1 for the right, mirroring the
 * carriage's lateral component.
 * @param head The head's turn from its rest.
 * @returns The turned frame; the same frame when the channel is not driven.
 */
export function earEquineExpressionPose(
  part: IAutoMovieModelPart,
  frame: IAutoMovieTransform,
  channel: IEquineExpressionPoseEar | undefined,
  sign: number,
  head: IAutoMovieQuaternion,
): IAutoMovieTransform {
  if (channel === undefined || channel.share <= 0) return frame;
  const now: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    frame.rotation,
    UP,
  );
  const wanted: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    head,
    AutoMovieEngineVector3.normalize({
      x: sign * channel.direction.x,
      y: channel.direction.y,
      z: channel.direction.z,
    }),
  );
  return aboutEquineExpressionPose(
    frame,
    startEquineExpressionPose(part, frame),
    AutoMovieEngineQuaternion.prepareSlerp(
      AutoMovieEngineQuaternion.identity(),
      AutoMovieEngineMath.rotationBetween(now, wanted),
    )(channel.share),
  );
}
