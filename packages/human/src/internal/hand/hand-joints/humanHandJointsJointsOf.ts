import { AutoMovieEngineSolidVector } from "@automovie/engine";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanHandDigit,
  IAutoMovieHumanHandForm,
  IAutoMovieHumanHandJoints,
  IAutoMovieHumanHandScales,
  IAutoMovieHumanHandWrist,
} from "@automovie/interface";

import { humanHandMapHandPoint } from "../hand-map/humanHandMapHandPoint";
import { humanHandJointsFrameOf } from "./humanHandJointsFrameOf";
import { humanHandJointsKnuckles } from "./humanHandJointsKnuckles";
import { humanHandJointsProximal } from "./humanHandJointsProximal";

/**
 * The knuckles and the thumb's base for a hand's scales. Each finger's
 * knuckle then moves onto the line of its proximal phalanx, which passes
 * through the finger's root at its web in the posture's direction, keeping
 * its station along the hand: the web, the root and the bone are one line,
 * as the posture was read.
 */
export function humanHandJointsJointsOf(
  hand: IAutoMovieHumanHandForm,
  measures: IAutoMovieHumanHandScales,
  law: IAutoMovieHumanHandWrist,
): IAutoMovieHumanHandJoints {
  const roots: AutoMovieVector3Tuple[] = hand.digits.map(
    (d: IAutoMovieHumanHandDigit): AutoMovieVector3Tuple =>
      humanHandMapHandPoint(d.centre, measures, law.wrist),
  );
  const joints: IAutoMovieHumanHandJoints = humanHandJointsKnuckles(
    law.crease,
    measures,
    roots,
  );
  const stations: AutoMovieVector3Tuple[] = [...joints.mcps];
  // The frame stands on the knuckles the lines move, so the two settle in
  // turns.
  for (let pass: number = 0; pass < FRAME_PASSES; pass++) {
    joints.frame = humanHandJointsFrameOf(law.crease, joints.mcps);
    for (let i: number = 1; i < joints.mcps.length; i++) {
      const d1: AutoMovieVector3Tuple = humanHandJointsProximal(
        i,
        joints.frame,
      );
      const back: number =
        AutoMovieEngineSolidVector.dot(
          AutoMovieEngineSolidVector.sub(roots[i]!, stations[i]!),
          joints.frame.along,
        ) / AutoMovieEngineSolidVector.dot(d1, joints.frame.along);
      joints.mcps[i] = AutoMovieEngineSolidVector.sub(
        roots[i]!,
        AutoMovieEngineSolidVector.scale(d1, back),
      );
    }
  }
  joints.frame = humanHandJointsFrameOf(law.crease, joints.mcps);
  return joints;
}

/**
 * Turns in which the knuckles and the frame standing on them settle: each moves the frame a tenth as much.
 */
const FRAME_PASSES: number = 3;
