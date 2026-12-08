import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineKinematics,
} from "@automovie/engine";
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
  const index: number = AutoMovieEngineBoneIndex[socket.bone];
  const point: ReturnType<
    typeof AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfacePoint
  > = AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfacePoint({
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
