import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreKinematics,
} from "@automovie/core";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanObject,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import type { IHumanGripFrame } from "./IHumanGripFrame";
import { bindHumanWornGripFrame } from "./bindHumanWornGripFrame";

/** Bind a bone demand slot and reader for the selected grip attachment. */
export function bindHumanGripFrame(
  body: IAutoMovieMotionHumanBody,
  grip: IAutoMovieMotionHumanObject.IGrip,
): IHumanGripFrame {
  if (grip.bone !== undefined) return bindHumanWornGripFrame(grip.bone);
  const socket: IAutoMovieMotionHumanBody["surfaces"]["sockets"]["gripLeft"] =
    body.surfaces.sockets[grip.side === "left" ? "gripLeft" : "gripRight"];
  const index: number = AutoMovieCoreBoneIndex[socket.bone];
  const point: ReturnType<
    typeof AutoMovieCoreKinematics.prepareResolveAutoMovieHumanoidSurfacePoint
  > = AutoMovieCoreKinematics.prepareResolveAutoMovieHumanoidSurfacePoint({
    ...socket,
    point: { ...socket.point },
  });
  return {
    index,
    frame: (bones: IAutoMovieResolvedBones): IAutoMovieRigidTransform => {
      const bone: IAutoMovieResolvedBone = bones[index]!;
      return { position: point(bone), rotation: { ...bone.worldRotation } };
    },
  };
}
