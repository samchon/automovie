/** A time exactly at a key. */
export interface IMotionKeyBoundary {
  readonly type: "key";
  readonly key: number;
}
