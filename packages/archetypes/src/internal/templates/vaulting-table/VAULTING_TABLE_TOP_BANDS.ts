import { AutoMovieArchetypeDraw } from "../../../primitives/assembly/AutoMovieArchetypeDraw";
import { VAULTING_TABLE_NORMS_SOURCE } from "./VAULTING_TABLE_NORMS_SOURCE";

export const VAULTING_TABLE_TOP_BANDS = {
  length: AutoMovieArchetypeDraw.band("m", 1.19, 1.21, VAULTING_TABLE_NORMS_SOURCE),
  width: AutoMovieArchetypeDraw.band("m", 0.89, 0.91, VAULTING_TABLE_NORMS_SOURCE),
} as const;
