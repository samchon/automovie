import type {
  IAutoMovieConstructionDiagnostic,
  IAutoMovieHumanPreparedSkinJaw,
} from "@automovie/interface";

import type { IAutoMovieHumanJawArticulation } from "../../typings/IAutoMovieHumanJawArticulation";
import { humanJawFlexion } from "./humanJawFlexion";
import { reachHumanJaw } from "./reachHumanJaw";

/**
 * Invert the increasing branch only, even if both branches attain this distance.
 *
 * A distance off that branch takes its nearer end, and the articulation names it.
 */
export function readHumanJawSeparation(
  jaw: IAutoMovieHumanPreparedSkinJaw,
  separation: number,
): IAutoMovieHumanJawArticulation {
  const notes: IAutoMovieConstructionDiagnostic[] = [];
  const beginsAtRest: boolean = jaw.phase <= 0;
  const reached: number = reachHumanJaw(
    "The distance between the edges of the incisors",
    separation,
    beginsAtRest ? jaw.neutral : jaw.minimumDistance,
    jaw.maximum,
    notes,
  );
  return {
    flexion: reached === jaw.maximum
      ? jaw.flexionLimit
      : beginsAtRest && reached === jaw.neutral
        ? 0
        : humanJawFlexion(jaw, reached) * (180 / Math.PI),
    jawForward: 0,
    jawLeft: 0,
    jawRight: 0,
    ...(notes.length && { diagnostics: notes }),
  };
}
