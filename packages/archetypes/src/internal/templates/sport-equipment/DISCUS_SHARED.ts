import { AutoMovieArchetypeDraw } from "../../../primitives/assembly/AutoMovieArchetypeDraw";
import { DISCUS_SOURCE } from "./DISCUS_SOURCE";

export const DISCUS_SHARED = {
  flat: AutoMovieArchetypeDraw.band("m", 0.05, 0.057, DISCUS_SOURCE),
  rim: AutoMovieArchetypeDraw.band("m", 0.012, 0.013, DISCUS_SOURCE),
};
