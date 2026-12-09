import type { IAutoMovieHumanSkinInstanceUpdateRefused } from "./IAutoMovieHumanSkinInstanceUpdateRefused";
import type { IAutoMovieHumanSkinInstanceUpdateSucceeded } from "./IAutoMovieHumanSkinInstanceUpdateSucceeded";

/** Result of updating a posed realistic Human instance. */
export type IAutoMovieHumanSkinInstanceUpdateResult =
  | IAutoMovieHumanSkinInstanceUpdateSucceeded
  | IAutoMovieHumanSkinInstanceUpdateRefused;
