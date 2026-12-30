import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanSkinSketch } from "../IHumanSkinSketch";
import type { HumanFaceLandmark } from "./HumanFaceLandmark";
import type { IHumanMouth } from "./IHumanMouth";

/** Head of one person with its lids, lips and ears, in millimetres: left, up and forward. */
export interface IHumanFace {
  /** False when the head field was refused. Its form remains drawable with unmeasured landmarks. */
  readonly mapped?: boolean;
  /** Parts by name. Paired parts are the left ones, and a right one that differs stands beside its left one as `<name>.right`. */
  readonly sketches: Readonly<Record<string, IHumanSkinSketch>>;
  readonly landmarks: Readonly<Record<HumanFaceLandmark, AutoMovieVector3Tuple>>;
  /** Corners of the right eye's lids where they lie, right of the midline. */
  readonly right: Readonly<Record<"endocanthion" | "exocanthion", AutoMovieVector3Tuple>>;
  readonly mouth: IHumanMouth;
  /** Borders of the red of the lips from the right corner to the left one. */
  readonly vermilion: { readonly upper: readonly AutoMovieVector3Tuple[]; readonly lower: readonly AutoMovieVector3Tuple[] };
}
