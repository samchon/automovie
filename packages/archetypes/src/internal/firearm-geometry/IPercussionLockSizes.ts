/** The authored build of a percussion lock and its rifle's ramrod, metres and degrees. */
export interface IPercussionLockSizes {
  /** The hammer off the barrel's line toward `-X`. */
  side: number;

  /** The hammer's pivot below the barrel's line and behind the breech. */
  pivotDrop: number;
  pivotBack: number;

  /** The hammer's head above the barrel's line and behind the breech. */
  head: number;
  headBack: number;

  /** The spur's end above the head and behind it. */
  spurRise: number;
  spurBack: number;

  /** The hammer's radius and its spur's. */
  hammer: number;
  spur: number;

  /** The nipple off the barrel's line toward `-X`, its foot above that line, and ahead of the breech. */
  nippleSide: number;
  nippleFoot: number;
  nippleAhead: number;

  /** The nipple's radius and height. */
  nipple: number;
  nippleHeight: number;

  /** The thickness of a cap's sheet. */
  cap: number;

  /** The hammer's turn from its rest on the nipple back to full cock, degrees. */
  cock: number;

  /** The ramrod's radius and its play in its channel and its pipe. */
  rod: number;
  play: number;

  /** The pipe's wall, its length, and its front end behind the muzzle. */
  pipe: number;
  pipeLength: number;
  pipeBack: number;

  /** Color of the hammer, the nipple, the ramrod and its pipe, as `#rrggbb`. */
  steelColor: string;

  /** Color of a cap. */
  capColor: string;
}
