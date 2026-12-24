/** The sizes of a bolt action, metres and degrees. */
export interface ILongGunLockSizesBolt {
  /** The handle's reach off the bore's axis. */
  reach: number;

  /** The bolt's stroke back. */
  stroke: number;

  /** The handle's lift, degrees. */
  lift: number;

  /** The bolt's radius and the handle's. */
  radius: number;
  handle: number;

  /** The bolt's body behind its stroke. */
  body: number;

  /** The handle's place ahead of the bolt's tail. */
  knob: number;

  /** The magazine's opening above the barrel's line. */
  well: number;

  /** The magazine's width under the bolt, and its floor below the barrel's line. */
  stack: number;
  floor: number;
}
