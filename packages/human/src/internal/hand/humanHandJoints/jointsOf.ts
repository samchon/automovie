import { AutoMovieEngineSolidVector } from "@automovie/engine";
import type { AutoMovieVector3Tuple, IAutoMovieHumanHandDigit, IAutoMovieHumanHandForm, IAutoMovieHumanHandJoints, IAutoMovieHumanHandScales, IAutoMovieHumanHandWrist } from "@automovie/interface";
import { AutoMovieHumanHandMap } from "../../../generation/AutoMovieHumanHandMap";

import { frameOf } from "./frameOf";
import { proximal } from "./proximal";
import { knuckles } from "./knuckles";

export function jointsOf(
  hand: IAutoMovieHumanHandForm,
  measures: IAutoMovieHumanHandScales,
  law: IAutoMovieHumanHandWrist,
): IAutoMovieHumanHandJoints {
  const roots: AutoMovieVector3Tuple[] = hand.digits.map(
    (d: IAutoMovieHumanHandDigit): AutoMovieVector3Tuple =>
      AutoMovieHumanHandMap.handPoint(d.centre, measures, law.wrist),
  );
  const joints: IAutoMovieHumanHandJoints = knuckles(
    law.crease,
    measures,
    roots,
  );
  const stations: AutoMovieVector3Tuple[] = [...joints.mcps];
  // The frame stands on the knuckles the lines move, so the two settle in
  // turns.
  for (let pass: number = 0; pass < FRAME_PASSES; pass++) {
    joints.frame = frameOf(law.crease, joints.mcps);
    for (let i: number = 1; i < joints.mcps.length; i++) {
      const d1: AutoMovieVector3Tuple = proximal(i, joints.frame);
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
  joints.frame = frameOf(law.crease, joints.mcps);
  return joints;
}

/*
 * Turns in which the knuckles and the frame standing on them settle: each moves the frame a tenth as much.
 */
const FRAME_PASSES: number = 3;
