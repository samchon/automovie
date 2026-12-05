import type { IAutoMovieHumanHandPosture } from "@automovie/interface";

import { HUMAN_HAND_POSTURE_FINGERS } from "./HUMAN_HAND_POSTURE_FINGERS";
import { HUMAN_HAND_POSTURE_RANGE } from "./HUMAN_HAND_POSTURE_RANGE";

/**
 * The thumb's resting flexion at its two joints, degrees, each about its
 * own bone toward the palm: the relaxed hand rests every digit at the same
 * share of its joints' ranges, so the thumb's MCP and IP take the fingers'
 * observed mean resting share of their MCP and PIP ranges ({@link FINGERS}
 * over {@link RANGE}, four reference bodies) times their own ranges. The
 * one reference thumb walked alone (f1) reads its proximal phalanx at about
 * 22 degrees from the hand's axis; a single reading is no rule, so it is a
 * check and not an input.
 */
export function humanHandPostureThumbRest(): IAutoMovieHumanHandPosture.IThumbRestResult {
  function mean(v: readonly number[]): number {
    return v.reduce((s: number, x: number): number => s + x, 0) / v.length;
  }

  return {
    mcp: (mean(HUMAN_HAND_POSTURE_FINGERS.proximal) / HUMAN_HAND_POSTURE_RANGE.fingerMcp) * HUMAN_HAND_POSTURE_RANGE.thumbMcp,
    ip: (mean(HUMAN_HAND_POSTURE_FINGERS.pip) / HUMAN_HAND_POSTURE_RANGE.fingerPip) * HUMAN_HAND_POSTURE_RANGE.thumbIp,
  };
}
