import type {
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanSeated,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

/** Name a rest or a hold a seat declares, on its carrier where it names the point. */
export function seatTarget(
  seat: IAutoMovieMotionHumanSeated.ISeat,
  point: string | undefined,
  transform: IAutoMovieRigidTransform | undefined,
): IAutoMovieMotionFrameTarget | undefined {
  if (seat.carrier !== undefined && point !== undefined)
    return { type: "site", entity: seat.carrier, site: point };
  return transform === undefined ? undefined : { type: "world", transform };
}
