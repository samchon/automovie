import { AutoMovieEngineQuaternion, AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieHumanLimbGoal,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

/*
 * Two limb goals blended by a share: the points and the bends linearly, the
 * rotations by spherical interpolation, the contacts linearly where both
 * declare one. The elbow rule and the freedom carry over where the two agree.
 * Parameter a: The goal at share 0.
 * Parameter b: The goal at share 1.
 * Parameter share: The share, in [0, 1].
 * Returns: The blended goal.
 */
export function humanReachTrajectoryBlend(
  a: IAutoMovieHumanLimbGoal,
  b: IAutoMovieHumanLimbGoal,
  share: number,
): IAutoMovieHumanLimbGoal {
  if (share <= 0) return a;
  if (share >= 1) return b;
  const rotation: IAutoMovieQuaternion | undefined =
    a.rotation === undefined || b.rotation === undefined
      ? (b.rotation ?? a.rotation)
      : AutoMovieEngineQuaternion.slerp(a.rotation, b.rotation, share);
  const contact: IAutoMovieVector3 | undefined =
    a.contact === undefined || b.contact === undefined
      ? share < 0.5
        ? a.contact
        : b.contact
      : AutoMovieEngineVector3.lerp(a.contact, b.contact, share);
  return {
    point: AutoMovieEngineVector3.lerp(a.point, b.point, share),
    bend: AutoMovieEngineVector3.lerp(a.bend, b.bend, share),
    ...(rotation === undefined ? {} : { rotation }),
    ...(contact === undefined ? {} : { contact }),
    ...(a.elbow !== undefined && a.elbow === b.elbow
      ? { elbow: a.elbow }
      : {}),
    ...(a.freedom !== undefined &&
    JSON.stringify(a.freedom) === JSON.stringify(b.freedom)
      ? { freedom: a.freedom }
      : {}),
  };
}
