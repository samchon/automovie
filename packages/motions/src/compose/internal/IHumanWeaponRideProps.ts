import type {
  IAutoMovieMotionHumanPerformerReader,
  IAutoMovieVector3,
} from "@automovie/interface";

/*
 * What a ride is built from.
 */
export interface IHumanWeaponRideProps {
  /*
   * The person the weapon met.
   * Returns: Their body and bone query.
   */
  other(): IAutoMovieMotionHumanPerformerReader;

  /*
   * Film second of the stop.
   */
  stop: number;

  /*
   * The stopped limb's own goal point as its law shows it, before any ride.
   * Parameter seconds: Film seconds; read at the stop only.
   * Returns: World metres.
   */
  goal(seconds: number): IAutoMovieVector3;

  /*
   * The met weapon's axis from the performer's own shown bones.
   * Parameter seconds: Film seconds, at or before the stop.
   * Returns: The axis ends, world metres.
   */
  axis(seconds: number): readonly [IAutoMovieVector3, IAutoMovieVector3];
}
