/** The sizes of a lever action, metres and degrees. */
export interface ILongGunLockSizesLever {
  /** The lever's swing and the hammer's fall, degrees. */
  swing: number;
  hammer: number;

  /** The lever's length. */
  loop: number;

  /** The lever's pivot below the barrel's line and ahead of the trigger. */
  drop: number;
  ahead: number;

  /** The lever's end below the barrel's line. */
  depth: number;

  /** The lever's and the hammer's radius. */
  radius: number;

  /** The hammer's pivot above the barrel's line and behind the breech. */
  rise: number;
  back: number;

  /** The spur above the barrel's line and ahead of the pivot. */
  spur: number;
  lean: number;
}
