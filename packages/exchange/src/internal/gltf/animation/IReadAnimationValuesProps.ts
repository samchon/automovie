import type {
  IAutoMovieNodeChannel,
  IAutoMovieTrack,
} from "@automovie/interface";

import type { IAutoMovieGltfInspection } from "../../../model/IAutoMovieGltfInspection";
import type { IAccessorSource } from "../accessor/IAccessorSource";

/** One sampler output and what its channel needs from it. */
export interface IReadAnimationValuesProps {
  source: IAccessorSource;
  /** The declared link to the output accessor. */
  accessor: unknown;
  path: string;
  property: IAutoMovieNodeChannel["path"];
  interpolation: IAutoMovieTrack["interpolation"];
  keyframes: number;
  /**
   * Morph targets of the moved mesh, one weight each at every key. `null` if the
   * node shows none, and the output's length then tells their number.
   */
  morphs: number | null;
  findings: IAutoMovieGltfInspection.IFinding[];
}
