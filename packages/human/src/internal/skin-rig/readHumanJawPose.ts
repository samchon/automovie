import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  IAutoMovieConstructionDiagnostic,
  IAutoMovieHumanPreparedSkinJaw,
} from "@automovie/interface";

import type { IAutoMovieHumanJawArticulation } from "../../typings/IAutoMovieHumanJawArticulation";
import type { IAutoMovieHumanJawPose } from "../../typings/IAutoMovieHumanJawPose";
import { reachHumanJaw } from "./reachHumanJaw";

/**
 * Turn a jaw pose into a prepared jaw's articulation.
 *
 * An opening is the way of the lower edges from rest. The distance between the upper
 * and the lower ones counts from another place and may shrink before it grows.
 *
 * A pose beyond what the jaw reaches takes the end of each motion, and the
 * articulation names it.
 *
 * @param jaw The prepared jaw.
 * @param pose The jaw pose, millimetres.
 * @returns The jaw's flexion and channel weights.
 */
export function readHumanJawPose(
  jaw: IAutoMovieHumanPreparedSkinJaw,
  pose: IAutoMovieHumanJawPose,
): IAutoMovieHumanJawArticulation {
  const notes: IAutoMovieConstructionDiagnostic[] = [];
  const opening: number = reachHumanJaw(
    "The opening",
    pose.opening ?? 0,
    0,
    jaw.travel,
    notes,
  );
  const lateral: number = reachHumanJaw(
    "The shift to the left",
    pose.lateralExcursion ?? 0,
    0 - jaw.lateral,
    jaw.lateral,
    notes,
  );
  const forward: number = reachHumanJaw(
    "The protrusion",
    pose.protrusion ?? 0,
    0,
    jaw.protrusion,
    notes,
  );
  return {
    flexion: opening === jaw.travel
      ? jaw.flexionLimit
      : 2 * AutoMovieGeometryMath.asin(opening / (2 * jaw.reach)) * (180 / Math.PI),
    jawForward: jaw.protrusion ? forward / jaw.protrusion : 0,
    jawLeft: lateral > 0 ? lateral / jaw.lateral : 0,
    jawRight: lateral < 0 ? -lateral / jaw.lateral : 0,
    ...(notes.length && { diagnostics: notes }),
  };
}
