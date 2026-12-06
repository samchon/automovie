import type {
  IAutoMovieMotionHumanBody,
  AutoMovieHumanSide,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
  IAutoMovieHumanoidSurfaces,
} from "@automovie/interface";
import {
  AutoMovieEngineKinematics,
  AutoMovieEngineBoneIndex,
} from "@automovie/engine";
import { HumanFootOutline } from "../../foot-support/HumanFootOutline";
import {
  prepareHumanFootSockets,
} from "../../foot-support/prepareHumanFootSockets";

/**
 * Read the same named sole sockets and outline corners from a displayed foot.
 */
export function prepareSolePoints(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
): (bones: IAutoMovieResolvedBones) => IAutoMovieVector3[] {
  // The outline's corners with the bone each rides.
  const outline: {
    place: ReturnType<
      typeof AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfacePlace
    >;
    at: number;
  }[] = HumanFootOutline(body, side).map(
    (frame: IAutoMovieHumanoidSurfaces.IFrame) => ({
      place:
        AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfacePlace(
          frame,
        ),
      at: AutoMovieEngineBoneIndex[frame.bone],
    }),
  );
  const sockets: ReturnType<typeof prepareHumanFootSockets> =
    prepareHumanFootSockets(body, side);
  return (bones: IAutoMovieResolvedBones): IAutoMovieVector3[] => [
    ...sockets(bones).map((socket): IAutoMovieVector3 => socket.point),
    ...outline.map(
      ({ place, at }): IAutoMovieVector3 => place(bones[at]!).point,
    ),
  ];
}
