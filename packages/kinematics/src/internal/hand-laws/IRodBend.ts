import type { IAutoMovieVector3 as Vector } from "@automovie/interface";

/** How a straight rod of equal hinges bends between its tip and a grip as the two come closer. */
export interface IRodBend {
  /** The distances from tip to grip that the hinges admit, in metres. The longest is the straight rod. */
  readonly shortest: number;
  readonly longest: number;
  /** The ways round in which the hinges turn farthest: 1 for positive travels, -1 for negative ones. */
  readonly sides: readonly (1 | -1)[];
  /** The way in which the middle of the rod leaves the chord for side 1, a unit vector in the model's frame. */
  readonly bow: Vector;
  /** Bend the rod to a distance from tip to grip, which is brought into the admitted ones. */
  at(chord: number, side: 1 | -1): {
    /** Degrees of each hinge between the tip and the grip. */
    readonly travels: Readonly<Record<string, number>>;
    /** From the grip to the tip, in the model's frame. */
    readonly tip: Vector;
  };
}
