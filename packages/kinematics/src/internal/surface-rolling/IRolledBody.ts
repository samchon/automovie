import type { IPlaceState } from "../least-work/IPlaceState";

/** A body with what rolling has added to its movement. */
export interface IRolledBody {
  /** Rates of the state. */
  readonly rates: Float64Array;

  /** What was added to each coordinate, and its rate. */
  readonly added: { readonly values: Float64Array; readonly rates: Float64Array };

  /** Rates of the coordinates as they are played. */
  readonly played: Float64Array;

  /** The root in the world. */
  readonly root: IPlaceState;

  /** The root without anything added, in the axes of the anchor. */
  readonly stated: IPlaceState;

  /** Greatest distance of a touch from the point about which something is turned, metres. */
  readonly reach: number;
}
