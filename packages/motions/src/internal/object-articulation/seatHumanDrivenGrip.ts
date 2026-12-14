import { AutoMovieCoreRigidTransform } from "@automovie/core";
import type {
  IAutoMovieMotionHumanPerformanceState,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

/**
 * Seat a retained hand on the driven endpoint without changing when it took
 * custody. Rebase any remaining in-hand displacement to that same instant.
 */
export function seatHumanDrivenGrip(
  grip: IAutoMovieMotionHumanPerformanceState.IGrip,
  drive: IAutoMovieMotionHumanPerformanceState.IDrivenPropSpan,
  hand: IAutoMovieRigidTransform,
): IAutoMovieMotionHumanPerformanceState.IGrip {
  const offset: IAutoMovieRigidTransform =
    AutoMovieCoreRigidTransform.prepareRelative(hand)(drive.frame(drive.end));
  if (grip.inHand === undefined) return { ...grip, start: drive.end, offset };
  const read: NonNullable<IAutoMovieMotionHumanPerformanceState.IGrip["inHand"]> = grip.inHand;
  const opening: IAutoMovieRigidTransform = AutoMovieCoreRigidTransform.inverse(
    read(drive.end, hand, grip.hand),
  );
  return {
    ...grip,
    start: drive.end,
    offset,
    inHand: (t, shown, readGrip): IAutoMovieRigidTransform =>
      AutoMovieCoreRigidTransform.prepareCompose(read(t, shown, readGrip))(
        opening,
      ),
  };
}
