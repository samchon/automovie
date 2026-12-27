/** Changes in a site's world angular velocity, as three by three matrices by rows. */
export interface ILooseSiteTurns {
  /** Radians per metre of point travel, in site point order. Empty for a root-only query. */
  readonly points: readonly (readonly number[])[];
  /** Radians per radian of root rotation. */
  readonly root: readonly number[];
}
