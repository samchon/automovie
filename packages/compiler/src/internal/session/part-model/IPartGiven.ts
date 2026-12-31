import type { AutoMovieModelUnit } from "@automovie/interface";

/** What an occurrence of a registered part model gives to it in place of its own statements. */
export interface IPartGiven {
  /** The referring use has already resolved its replacement draw. */
  readonly resolved?: true;

  /** Quantities by name, each of which is the size. */
  readonly values: Readonly<Record<string, number>>;

  /** Units of these quantities, as far as the occurrence knows them. */
  readonly units: Readonly<Record<string, AutoMovieModelUnit>>;

  /** Explicit choice options selected for the referenced model's root draw, by axis name. */
  readonly choices?: Readonly<Record<string, string>>;

  /** Seed that the model draws from. Absent, it draws from its own, or from none. */
  readonly seed?: number;

  /** Effective positive uniform scale factor forwarded to the referenced model root (#8814). Absent means `1`. */
  readonly scale?: number;
}
