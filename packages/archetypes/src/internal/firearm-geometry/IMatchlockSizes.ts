/** The authored build of a matchlock's lock, metres and degrees. */
export interface IMatchlockSizes {
  /** The serpentine's pivot off the barrel's line toward `-X` and behind the breech. */
  side: number;
  behind: number;

  /** The serpentine's height, half of it above its pivot. */
  serpentine: number;

  /** The pan's middle off the barrel's line and ahead of the breech. */
  panSide: number;
  panAhead: number;

  /** The pan's size, and its middle above the barrel's line. */
  pan: Readonly<Record<"width" | "height" | "depth", number>>;
  panRise: number;

  /** The serpentine's section across the gun and along it. */
  arm: Readonly<Record<"width" | "depth", number>>;

  /** The thumb's place on the serpentine above its lower end. */
  thumb: number;

  /** Where the burning end lies from the pan's middle: outward and up. */
  burn: Readonly<Record<"side" | "up", number>>;

  /** The match cord's radius. */
  cord: number;

  /** How far the cord runs back from the jaw, and how far it sinks there. */
  tail: number;
  sag: number;

  /** The serpentine's turn from the pan back to its cock, degrees. */
  cock: number;

  /** Color of the pan and the serpentine, as `#rrggbb`. */
  steelColor: string;

  /** Color of the match cord. */
  cordColor: string;
}
