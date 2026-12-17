import { AutoMovieCoreSolidVector } from "@automovie/core";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanJointTransition,
} from "@automovie/interface";

import { HUMAN_SKIN_STEP_LEVEL } from "../../anatomical-support/skin-step/HUMAN_SKIN_STEP_LEVEL";
import { HUMAN_SKIN_STEP_SLOPE } from "../../anatomical-support/skin-step/HUMAN_SKIN_STEP_SLOPE";
import { humanSegmentFrameUnit } from "../../kinematics/segment-frame/humanSegmentFrameUnit";
import { HUMAN_JOINT_TRANSITION_SECTORS } from "./HUMAN_JOINT_TRANSITION_SECTORS";
import { HUMAN_JOINT_TRANSITION_STRETCH } from "./HUMAN_JOINT_TRANSITION_STRETCH";
import { humanJointTransitionEvaluate } from "./humanJointTransitionEvaluate";

/**
 * Measure a transition's half width per sector.
 *
 * @param input The samples, the plane and the joint's turn.
 * @returns The sector profile; its `most` is the widest sector's half.
 */
export function humanJointTransitionMeasure(
  input: IAutoMovieHumanJointTransition.IMeasure,
): IAutoMovieHumanJointTransition.ISectors {
  const n: AutoMovieVector3Tuple = input.normal;
  const a: AutoMovieVector3Tuple = Math.abs(n[0]) < 0.9 ? FORWARD : LEFT;
  const u: AutoMovieVector3Tuple = humanSegmentFrameUnit(
    AutoMovieCoreSolidVector.sub(
      a,
      AutoMovieCoreSolidVector.scale(n, AutoMovieCoreSolidVector.dot(a, n)),
    ),
  );
  const v: AutoMovieVector3Tuple = AutoMovieCoreSolidVector.cross(n, u);
  const most: number = Math.max(input.least, input.most);
  // Half width per metre of rho that holds the stretch bound (derived): the
  // step's peak slope SLOPE/h times the blend's angular slope 4 tan(theta/4)
  // times rho stays at STRETCH - 1. Rho is read square to the normal, in the
  // registered frame, metres; the result feeds the plane's step through `half`.
  const gain: number =
    (4 * Math.tan(input.turn / 4) * HUMAN_SKIN_STEP_SLOPE) /
    (HUMAN_JOINT_TRANSITION_STRETCH - 1);
  const points: Float64Array = input.points;
  let widest: number = input.least;
  let bins: number[] = [];
  for (let pass: number = 0; pass < 2; pass++) {
    const rho: number[] = new Array<number>(HUMAN_JOINT_TRANSITION_SECTORS).fill(
      0,
    );
    for (let i: number = 0; i < points.length / 3; i++) {
      if (!input.held(i)) continue;
      const r: AutoMovieVector3Tuple = [
        points[3 * i]! - input.at[0],
        points[3 * i + 1]! - input.at[1],
        points[3 * i + 2]! - input.at[2],
      ];
      if (
        Math.abs(AutoMovieCoreSolidVector.dot(r, n)) >
        HUMAN_SKIN_STEP_LEVEL * widest
      )
        continue;
      const x: number = AutoMovieCoreSolidVector.dot(r, u);
      const y: number = AutoMovieCoreSolidVector.dot(r, v);
      const k: number =
        Math.floor(
          ((Math.atan2(y, x) + 2 * Math.PI) / (2 * Math.PI)) * HUMAN_JOINT_TRANSITION_SECTORS,
        ) % HUMAN_JOINT_TRANSITION_SECTORS;
      rho[k] = Math.max(rho[k]!, Math.hypot(x, y));
    }
    // A sector with no skin of its own takes the widest's.
    const fill: number = Math.max(...rho);
    bins = rho.map((r: number): number =>
      Math.min(most, Math.max(input.least, gain * (r > 0 ? r : fill))),
    );
    widest = Math.max(...bins);
  }
  const terms: [number, number, number, number, number] = [0, 0, 0, 0, 0];
  bins.forEach((h: number, k: number): void => {
    const phi: number = ((k + 0.5) / HUMAN_JOINT_TRANSITION_SECTORS) * 2 * Math.PI;
    terms[0] += h / HUMAN_JOINT_TRANSITION_SECTORS;
    terms[1] += (2 * h * Math.cos(phi)) / HUMAN_JOINT_TRANSITION_SECTORS;
    terms[2] += (2 * h * Math.sin(phi)) / HUMAN_JOINT_TRANSITION_SECTORS;
    terms[3] += (2 * h * Math.cos(2 * phi)) / HUMAN_JOINT_TRANSITION_SECTORS;
    terms[4] += (2 * h * Math.sin(2 * phi)) / HUMAN_JOINT_TRANSITION_SECTORS;
  });

  // Two harmonics round a sector's peak off, so the profile rises by its
  // largest shortfall and covers every sector's need.
  let short: number = 0;
  bins.forEach((h: number, k: number): void => {
    const phi: number = ((k + 0.5) / HUMAN_JOINT_TRANSITION_SECTORS) * 2 * Math.PI;
    short = Math.max(short, h - humanJointTransitionEvaluate(terms, phi));
  });
  terms[0] += short;
  return { u, v, terms, least: input.least, most: Math.min(most, widest) };
}

/**
 * Forward in the registered frame.
 */
const FORWARD: AutoMovieVector3Tuple = [1, 0, 0];

/**
 * The figure's left in the registered frame.
 */
const LEFT: AutoMovieVector3Tuple = [0, 0, 1];
