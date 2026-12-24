import type {
  IAutoMovieConstructionDiagnostic,
  IAutoMovieHumanPreparedSkinJaw,
} from "@automovie/interface";

import type { IAutoMovieHumanJawArticulation } from "../../typings/IAutoMovieHumanJawArticulation";
import type { IAutoMovieHumanJawPose } from "../../typings/IAutoMovieHumanJawPose";
import { admitsHumanJawMix } from "./admitsHumanJawMix";
import { reachHumanJaw } from "./reachHumanJaw";

/**
 * Turn a jaw pose into a prepared jaw's articulation.
 *
 * Every opening command measures lower edge travel from neutral. Absolute
 * ruler distance has a different origin and may decrease before it rises.
 *
 * A pose beyond what the jaw reaches takes the end of each motion. Motions that
 * the jaw does not reach together shrink by one factor. The articulation names
 * both.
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
    jaw.type === "chord" ? 2 * jaw.reach : jaw.travel,
    notes,
  );
  const lateral: number = reachHumanJaw(
    "The shift to the left",
    pose.lateralExcursion ?? 0,
    jaw.type === "chord" ? -jaw.lateral : -jaw.right,
    jaw.type === "chord" ? jaw.lateral : jaw.left,
    notes,
  );
  const forward: number = reachHumanJaw(
    "The protrusion",
    pose.protrusion ?? 0,
    0,
    jaw.protrusion,
    notes,
  );
  if (jaw.type === "central-edge-ruler-v2") {
    const flexion: number = opening === 0
      ? 0
      : opening === jaw.travel
        ? jaw.flexionLimit
        : 2 * Math.asin(opening / (2 * jaw.reach)) * (180 / Math.PI);
    const jawForward: number = forward === 0 ? 0 : forward / jaw.protrusion;
    const jawLeft: number = lateral <= 0 ? 0 : lateral / jaw.left;
    const jawRight: number = lateral >= 0 ? 0 : -lateral / jaw.right;
    const shares: number[] = [
      flexion / jaw.flexionLimit,
      jawForward,
      jawLeft,
      jawRight,
    ];
    const mixed: boolean = admitsHumanJawMix(shares);
    const kept: number = mixed
      ? 1
      : 1 / shares.reduce((sum, share) => sum + share, 0);
    if (!mixed) notes.push({
      node: "jaw",
      contract: "the jaw reaches its motions together",
      detail: `The jaw does not open, come forward and move aside this far at once. Each motion is drawn at ${(100 * kept).toFixed(0)} percent.`,
    });
    return tell(
      {
        flexion: kept * flexion,
        jawForward: kept * jawForward,
        jawLeft: kept * jawLeft,
        jawRight: kept * jawRight,
      },
      notes,
    );
  }
  return tell(
    {
      flexion: 2 * Math.asin(opening / (2 * jaw.reach)) * (180 / Math.PI),
      jawForward: jaw.protrusion ? forward / jaw.protrusion : 0,
      jawLeft: jaw.lateral ? Math.max(0, lateral / jaw.lateral) : 0,
      jawRight: jaw.lateral ? Math.max(0, -lateral / jaw.lateral) : 0,
    },
    notes,
  );
}

function tell(
  articulation: IAutoMovieHumanJawArticulation, notes: readonly IAutoMovieConstructionDiagnostic[],
): IAutoMovieHumanJawArticulation {
  return notes.length ? { ...articulation, diagnostics: notes } : articulation;
}
