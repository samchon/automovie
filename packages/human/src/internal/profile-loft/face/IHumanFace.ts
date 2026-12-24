import type { AutoMovieGeometryLoftAssembly } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { HumanFaceLandmark } from "./HumanFaceLandmark";
import type { IHumanMouth } from "./IHumanMouth";

/** Head of one person with its lids, lips and ears, in millimetres: left, up and forward. */
export interface IHumanFace {
  /** Parts by name. Paired parts are the left ones. */
  readonly sketches: Readonly<Record<string, AutoMovieGeometryLoftAssembly.ISketch>>;
  readonly landmarks: Readonly<Record<HumanFaceLandmark, AutoMovieVector3Tuple>>;
  readonly mouth: IHumanMouth;
  /** Borders of the red of the lips from the right corner to the left one. */
  readonly vermilion: { readonly upper: readonly AutoMovieVector3Tuple[]; readonly lower: readonly AutoMovieVector3Tuple[] };
}
