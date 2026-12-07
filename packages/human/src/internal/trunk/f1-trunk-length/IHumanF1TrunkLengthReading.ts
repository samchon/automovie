import type { AutoMovieVector3Tuple } from "@automovie/interface";

/**
 * What a person's frames say of the trunk path: its direction and length,
 * and each segment's change along it.
 */
export interface IHumanF1TrunkLengthReading {
  /** The path's unit direction. */
  tangent: AutoMovieVector3Tuple;

  /** The path's length, mm. */
  end: number;

  /** The hip centres' station, mm. */
  hip: number;

  /** Suprasternale's station, mm. */
  suprasternale: number;

  /** The hip centres' move along the path, mm. */
  shift: number;

  /** The change of the hip-to-suprasternale run, mm. */
  trunk: number;

  /** The change of the suprasternale-to-bitragion run, mm. */
  neck: number;

  /** The change of the head's height above the bitragion midpoint, mm. */
  head: number;
}
