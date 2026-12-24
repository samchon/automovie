import type {
  IAutoMovieConstructionDiagnostic,
  IAutoMovieHumanPreparedSkinJaw,
} from "@automovie/interface";

import type { IAutoMovieHumanJawArticulation } from "../../typings/IAutoMovieHumanJawArticulation";
import { humanJawFlexion } from "./humanJawFlexion";
import { reachHumanJaw } from "./reachHumanJaw";
import { readHumanJawPose } from "./readHumanJawPose";

/**
 * Invert the increasing branch only, even if both branches attain this distance.
 *
 * A distance off that branch takes its nearer end. A jaw without a measured upper
 * edge opens by the distance from its place at rest. The articulation names both.
 */
export function readHumanJawSeparation(
  jaw: IAutoMovieHumanPreparedSkinJaw,
  separation: number,
): IAutoMovieHumanJawArticulation {
  const notes: IAutoMovieConstructionDiagnostic[] = [];
  if (jaw.type === "chord") {
    const { diagnostics = [], ...articulation } = readHumanJawPose(jaw, {
      opening: separation,
    });
    return { ...articulation, diagnostics: [{
      node: "jaw",
      contract: "the edge of the upper incisors is measured",
      detail: "No edge of the upper incisors was measured for this jaw, so its distance to the lower ones is unknown. The jaw opens by the distance asked for from its place at rest.",
    }, ...diagnostics] };
  }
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
