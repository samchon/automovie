/** What no record of a period gun gives, metres and ratios, all of it authored. */
export interface IStagePeriodGunBuild {
  /** The barrel's outside radius. */
  radius: number;

  /** The bore's diameter. */
  bore: number;

  /** The solid breech behind the bore. */
  plug: number;

  /** From the butt plate to the trigger's face. */
  pull: number;

  /** The butt's full depth from the butt plate, before it tapers to the wrist. */
  butt: number;

  /** The room behind the trigger that the stock leaves for the hand. */
  handRoom: number;

  /** The butt's top above the barrel's line. */
  comb: number;

  /** The density of the stock and the fore-stock against the steel's. */
  density: number;

  /** The wrist's radius, and its line below the barrel's at the stock. */
  wristRadius: number;
  wristDrop: number;

  /** The fore-stock's share of the stock's width. */
  foreWidth: number;

  /** The fore-stock's underside below the barrel's line. */
  foreDrop: number;

  /** How far behind the muzzle the fore-stock ends. */
  foreShort: number;

  /** The hand's opening round the fore-stock. */
  foreHold: number;

  /** The trigger's middle below the barrel's line, and its size. */
  triggerDrop: number;
  trigger: { width: number; height: number; depth: number };

  /** The share of the trigger's travel after which the sear lets the lock go. */
  release: number;

  /** Color of the stock, the wrist and the fore-stock, as `#rrggbb`. */
  woodColor: string;

  /** Color of the barrel and the trigger. */
  steelColor: string;
}
