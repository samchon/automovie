/** A lever's reach, its turn from rest and the reach's change per unit rise. */
export interface ILift {
  /** The horizontal distance from the pivot to the coupling, metres. */
  reach: number;

  /** The turn from rest about the root's `X` that lifts the coupling, radians. */
  pitch: number;

  /** The reach's change per metre the site rises over the pivot. */
  climb: number;
}
