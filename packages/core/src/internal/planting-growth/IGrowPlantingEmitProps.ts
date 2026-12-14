import type { IAutoMovieVector3 } from "@automovie/interface";

/** One branch waiting to be grown. */
export interface IGrowPlantingEmitProps {
  /** The branch's recipe-local path id. */
  id: string;

  /** The parent branch's id, or null for the trunk. */
  parent: string | null;

  /** The branch's level, zero for the trunk. */
  level: number;

  /** The branch's seed key. */
  key: number;

  /** The branch's base. */
  base: IAutoMovieVector3;

  /** The branch's unit axis. */
  axis: IAutoMovieVector3;

  /** The fully grown length in metres, jitter included. */
  fullLength: number;

  /** The radius at the base in metres. */
  radiusStart: number;
}
