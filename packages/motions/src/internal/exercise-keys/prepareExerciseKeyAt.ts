import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineKinematics,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanExerciseKey,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * Prepare a pin's place on resolved bones: a bone's origin, or a grip
 * socket's point on its hand.
 * Parameter body: The body.
 * Parameter pin: The bone or grip socket.
 * Returns: The place on the resolved bones, world metres; it throws when the
 * rig has no such bone.
 */
export function prepareExerciseKeyAt(
  body: IAutoMovieMotionHumanBody,
  pin: IAutoMovieMotionHumanExerciseKey.Pin,
): (resolved: IAutoMovieResolvedBones) => IAutoMovieVector3 {
  if (pin === "gripLeft" || pin === "gripRight") {
    const socket: IAutoMovieMotionHumanBody["surfaces"]["sockets"]["gripLeft"] =
      body.surfaces.sockets[pin];
    const index: number = AutoMovieEngineBoneIndex[socket.bone];
    const point: ReturnType<
      typeof AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfacePoint
    > =
      AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfacePoint(
        socket,
      );
    return (resolved: IAutoMovieResolvedBones): IAutoMovieVector3 => {
      const bone: IAutoMovieResolvedBone | undefined = resolved[index];
      if (bone === undefined)
        throw new Error(`The rig has no bone ${socket.bone}`);
      return point(bone);
    };
  }
  const index: number = AutoMovieEngineBoneIndex[pin];
  return (resolved: IAutoMovieResolvedBones): IAutoMovieVector3 => {
    const found: IAutoMovieVector3 | undefined =
      resolved[index]?.worldPosition;
    if (found === undefined) throw new Error(`The rig has no bone ${pin}`);
    return found;
  };
}
