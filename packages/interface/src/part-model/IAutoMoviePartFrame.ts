/** Rigid coordinate frame in metres and right-handed unit quaternion orientation. */
export interface IAutoMoviePartFrame {
  /** Origin translation `[x, y, z]` in metres. */
  readonly xyz: readonly [number, number, number];

  /** Right-handed unit quaternion `[x, y, z, w]` orienting local axes in the parent frame. */
  readonly xyzw: readonly [number, number, number, number];
}
