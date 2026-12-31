import type { PartMeasure } from "./PartMeasure";

/** The round surface by which a fixture rolls as its joint turns. */
export interface IPartTread {
  /** The fixture's own port on the axis, from whose origin the width counts along `+Y`. */
  readonly port: string;

  /** Rolling radius in metres. */
  readonly radius: PartMeasure;

  /** Width of the tread in metres. */
  readonly width: PartMeasure;

  /** What touches the ground. */
  readonly material: string;
}
