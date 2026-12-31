import type { IAutoMoviePartAssembly } from "@automovie/interface";

/** One authored count of a part and what it builds. */
export interface IAuthoredCount {
  /** The part with this count, or with its own where none is given. */
  readonly part: (count?: number) => IAutoMoviePartAssembly;

  /** Name of the input, which ends the path of a finding. */
  readonly input: string;

  /** The fewest that the part can have. */
  readonly least: number;

  /** How many of `group` a valid count builds. */
  readonly built: (count: number) => number;

  /** The parts that a refused count leaves out. */
  readonly group: RegExp;

  /** The sites that go with them. Absent, the group has none. */
  readonly named?: RegExp;

  /** The mass that stands where the count is refused, kilograms. */
  readonly kg: number;
}
