import type {
  IAutoMovieHumanJawArticulation,
  IAutoMovieHumanJawPose,
  IAutoMovieHumanPreparedSkinJaw,
} from "@automovie/interface";

import { admitsHumanJawMix } from "./admitsHumanJawMix";

/**
 * Turn a jaw pose into a prepared jaw's articulation.
 *
 * Every opening command measures lower edge travel from neutral. Absolute
 * ruler distance has a different origin and may decrease before it rises.
 *
 * @param jaw The prepared jaw.
 * @param pose The jaw pose, millimetres.
 * @returns The jaw's flexion and channel weights.
 */
export function readHumanJawPose(
  jaw: IAutoMovieHumanPreparedSkinJaw,
  pose: IAutoMovieHumanJawPose,
): IAutoMovieHumanJawArticulation {
  const opening: number = pose.opening ?? 0;
  const lateral: number = pose.lateralExcursion ?? 0;
  const forward: number = pose.protrusion ?? 0;
  if (jaw.type === "central-edge-ruler-v2") {
    if (opening < 0 || opening > jaw.travel)
      throw new RangeError("Opening exceeds the registered range.");
    if (
      forward < 0 ||
      forward > jaw.protrusion ||
      lateral > jaw.left ||
      -lateral > jaw.right
    )
      throw new RangeError("Jaw excursion exceeds the registered guidance.");
    const flexion: number = opening === 0
      ? 0
      : opening === jaw.travel
        ? jaw.flexionLimit
        : 2 * Math.asin(opening / (2 * jaw.reach)) * (180 / Math.PI);
    const jawForward: number = forward === 0 ? 0 : forward / jaw.protrusion;
    const jawLeft: number = lateral <= 0 ? 0 : lateral / jaw.left;
    const jawRight: number = lateral >= 0 ? 0 : -lateral / jaw.right;
    if (!admitsHumanJawMix([flexion / jaw.flexionLimit, jawForward, jawLeft, jawRight]))
      throw new RangeError("The combined jaw motion exceeds the registered ends.");
    return { flexion, jawForward, jawLeft, jawRight };
  }
  const unit = (x: number): number => Math.min(1, Math.max(0, x));
  return {
    flexion: opening <= 0
      ? 0
      : 2 * Math.asin(Math.min(1, opening / (2 * jaw.reach))) * (180 / Math.PI),
    jawForward: jaw.protrusion ? unit(forward / jaw.protrusion) : 0,
    jawLeft: jaw.lateral ? unit(lateral / jaw.lateral) : 0,
    jawRight: jaw.lateral ? unit(-lateral / jaw.lateral) : 0,
  };
}
