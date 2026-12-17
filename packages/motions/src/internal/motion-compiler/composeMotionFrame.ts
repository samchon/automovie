import { AutoMovieCoreRigidTransform } from "@automovie/core";
import type {
  IAutoMovieMotionTransformTrack,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

/** Bind X_world,parent once. Only X_parent,child moves during the common window. */
export function composeMotionFrame(
  held: IAutoMovieMotionTransformTrack,
  local: IAutoMovieMotionTransformTrack,
): IAutoMovieMotionTransformTrack | undefined {
  const start: number = Math.max(held.start, local.start);
  const end: number = Math.min(held.end, local.end);
  if (start > end) return undefined;
  const compose: ReturnType<typeof AutoMovieCoreRigidTransform.prepareCompose> =
    AutoMovieCoreRigidTransform.prepareCompose(held.at(start));
  return {
    type: "transform", start, end,
    channel: { ...local.channel, toFrame: held.channel.toFrame },
    at(time: number): IAutoMovieRigidTransform {
      if (!Number.isFinite(time))
        throw new RangeError("A frame sample requires finite film seconds.");
      const result: IAutoMovieRigidTransform = compose(local.at(Math.min(end, Math.max(start, time))));
      const { x, y, z }: IAutoMovieRigidTransform["position"] = result.position;
      if (!Number.isFinite(x) || !Number.isFinite(y) || !Number.isFinite(z))
        throw new RangeError("The composed position exceeds the finite coordinate range.");
      return result;
    },
  };
}
