/** A wheel's spin on one belt side. */
export interface ITrackedSpin<Link extends string> {
  /** The wheel's spin link. */
  link: Link;

  /** The belt the wheel rides: 0 left, 1 right. */
  side: 0 | 1;

  /** The spin's signed degrees per metre of belt travel. */
  degreesPerMetre: number;

  /** The joint travel of a spin in degrees. */
  travel: (degrees: number) => number;

  /** The wheel's circumference, metres. */
  circumference: number;
}
