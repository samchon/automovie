import type { AutoMovieHumanF1NativeSites } from "../../../generation/f1/AutoMovieHumanF1NativeSites";
import "../../../generation/f1/AutoMovieHumanF1Placing";
import { HUMAN_F1_NATIVE_SITES_F1 } from "./HUMAN_F1_NATIVE_SITES_F1";
import { humanF1NativeSitesEvaluate } from "./humanF1NativeSitesEvaluate";

/** f1's sites by their definitions, evaluated once. */
export const HUMAN_F1_NATIVE_SITES_REFERENCE: AutoMovieHumanF1NativeSites.ISites = humanF1NativeSitesEvaluate(
  HUMAN_F1_NATIVE_SITES_F1,
);
