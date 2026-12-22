/** How far apart two hands or two feet hold a bar, metres. */
interface IClimbSpread {
  /** Side by side on a level bar. */
  beside: number;

  /** One over the other on an upright bar. */
  above: number;
}

/** The measurements of a climbing body. Heights stand over the soles, metres. */
export interface IClimbBody {
  /** The highest grip of an upright stance. */
  reach: number;

  /** The shoulders of an upright stance. */
  shoulder: number;

  /** The root of an upright stance. */
  stand: number;

  /** The root over the soles of fully folded legs. */
  crouch: number;

  /** The mass centre of an upright stance. */
  centre: number;

  /** The grip of an arm that hangs at the side. */
  rest: number;

  hands: IClimbSpread;
  feet: IClimbSpread;
}
