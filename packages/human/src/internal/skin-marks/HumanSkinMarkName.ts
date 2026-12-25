import type { IAutoMovieHumanSkinMarks } from "@automovie/interface";

/** Word of a kind of mark. */
export type HumanSkinMarkName = Exclude<keyof IAutoMovieHumanSkinMarks, "own">;
