import { AutoMovieArchetypeDraw } from "../../../primitives/assembly/AutoMovieArchetypeDraw";
import { SKI_SOURCE } from "./SKI_SOURCE";

export const SKI_BANDS: Readonly<Record<"thickness", import("@automovie/interface").IAutoMovieModelBand>> = {
  thickness: AutoMovieArchetypeDraw.band("m", 0.015, 0.03, SKI_SOURCE),
};
