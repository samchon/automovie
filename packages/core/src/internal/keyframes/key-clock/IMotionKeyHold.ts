/** A time outside the keys, or on a single key, held at an end key. */
export interface IMotionKeyHold {
  readonly type: "hold";
  readonly key: number;
}
