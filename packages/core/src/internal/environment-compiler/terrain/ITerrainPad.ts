import type {
  IAutoMovieEnvironmentPad,
  IAutoMovieTransform,
} from "@automovie/interface";

import type { ITerrainArea } from "./ITerrainArea";

/** A pad in the world. */
export interface ITerrainPad {
  /** What the author states. */
  readonly source: IAutoMovieEnvironmentPad;

  /** Its separate parts. */
  readonly areas: readonly ITerrainArea[];

  /** The middle of its area at its level, turned as the frame it lies in. */
  readonly frame: IAutoMovieTransform;
}
