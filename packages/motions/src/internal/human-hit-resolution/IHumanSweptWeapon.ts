import type {
  IAutoMovieResolveContactEvents,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * A prepared weapon swept over the film: live over a stated window, and placed
 * by its carrier alone, whatever stops a search has found.
 */
export interface IHumanSweptWeapon extends IAutoMovieResolveContactEvents.IWeapon {
  /** When it starts to be live, film seconds. */
  start: number;

  /** When it stops being live, film seconds. */
  end: number;

  /** Its tip at a film second, world metres. */
  position(t: number): IAutoMovieVector3;

  /** Its other end at a film second, world metres. */
  tail(t: number): IAutoMovieVector3;

  /** Its carried axis, including the approach to its live window. */
  carried(t: number): IAutoMovieResolveContactEvents.IWeaponFrame;
}
