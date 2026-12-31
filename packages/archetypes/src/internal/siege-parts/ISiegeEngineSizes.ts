import type { IObjectPart } from "../object-parts/IObjectPart";

type Measure = IObjectPart.Measure;

/** Every size of a siege engine's part, metres, degrees and kilograms. */
export interface ISiegeEngineSizes {
  /** Mass of the whole engine; by its matter when absent. */
  readonly kg: number | undefined;

  /** The arm's long and short ends from its axle, and its mass; by its matter when absent. */
  readonly armLength: Measure;
  readonly shortArm: Measure;
  readonly armKg: Measure | undefined;

  /** Radii of the arm up to the axle and at its tip, and of the axle. */
  readonly butt: Measure;
  readonly tip: Measure;
  readonly axle: Measure;

  /** The axle above the ground, and the frame across both posts. */
  readonly axleHeight: Measure;
  readonly frameWidth: Measure;

  /** The sides of the square posts and the height of the ground frame. */
  readonly post: Measure;
  readonly beam: Measure;

  /** The hanging box's side and its mass, which is absent where a crew pulls. */
  readonly boxSide: Measure;
  readonly boxKg: Measure | undefined;

  /** How far the long end is drawn down from level. */
  readonly cocked: number;

  /** Radius of the release rod, its length and how far it is drawn. */
  readonly pin: Measure;
  readonly pinLength: Measure;
  readonly pinTravel: number;

  /** The windlass: its height, its drum's radius, its crank, the crank's handle and its ratio. */
  readonly winchHeight: Measure;
  readonly drum: Measure;
  readonly winchRadius: Measure;
  readonly crankGrip: Measure;
  readonly winchRatio: number;

  /** The square cradle outside, the height of its sides and the thickness of floor and sides. */
  readonly pouchWidth: Measure;
  readonly pouchDepth: Measure;
  readonly pouchWall: Measure;

  /** Radius of the slings' cords. */
  readonly cord: Measure;

  /** From the arm's tip to the middle of a hung pouch; the pouch lies on the arm when absent. */
  readonly slingLength: Measure | undefined;

  /** The hook at the tip and how far it bends up from the arm. */
  readonly hookLength: Measure;
  readonly hookAngle: number;
}
