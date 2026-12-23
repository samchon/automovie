import type { IHumanHairLocks } from "./IHumanHairLocks";

/** Every hair of one cut as a polyline from its root to its tip. */
export interface IHumanHairStrands {
  /**
   * Number of hairs.
   *
   * @type uint32
   * @minimum 1
   */
  readonly count: number;

  /**
   * Points of each hair.
   *
   * @type uint32
   * @minimum 2
   */
  readonly points: number;

  /** Points hair by hair, three numbers each, figure metres. */
  readonly positions: Float64Array;

  /** Half width at each point, metres. */
  readonly radii: Float32Array;

  /** Brightness of each hair over the cut's own colour. */
  readonly tones: Float32Array;

  /** Stream states, one per hair. */
  readonly keys: Uint32Array;

  /** Locks of hair that hangs, absent on hair that lies or stands by itself. */
  readonly locks?: IHumanHairLocks;
}
