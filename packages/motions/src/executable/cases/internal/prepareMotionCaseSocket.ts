import { AutoMovieCoreKinematics } from "@automovie/core";
import { AutoMovieGeometryBoneIndex } from "@automovie/geometry";
import type {
  AutoMovieHumanoidSocket,
  IAutoMovieHumanoidSurfaces,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPerformance,
  IAutoMovieVector3,
} from "@automovie/interface";

/*
 * A body socket's displayed world point in a capture: the socket's bone-local
 * point placed on that bone as the performance shows it at a film second.
 * Parameter body: The body's surfaces.
 * Parameter performance: The performance's bones.
 * Parameter subject: The performer.
 * Parameter name: The socket.
 * Returns: The reader of the point at a film second, world metres.
 */
export function prepareMotionCaseSocket(
  body: Pick<IAutoMovieMotionHumanBody, "surfaces">,
  performance: Pick<IAutoMovieMotionHumanPerformance.IView, "bones">,
  subject: string,
  name: AutoMovieHumanoidSocket,
): (t: number) => IAutoMovieVector3 {
  const frame: IAutoMovieHumanoidSurfaces.IFrame = body.surfaces.sockets[name];
  const place: ReturnType<
    typeof AutoMovieCoreKinematics.prepareResolveAutoMovieHumanoidSurfacePlace
  > = AutoMovieCoreKinematics.prepareResolveAutoMovieHumanoidSurfacePlace(
    frame,
  );
  const bone: number = AutoMovieGeometryBoneIndex[frame.bone];
  const bonesOf: ReturnType<typeof performance.bones> =
    performance.bones(subject);
  return (t: number): IAutoMovieVector3 => place(bonesOf(t)[bone]!).point;
}
