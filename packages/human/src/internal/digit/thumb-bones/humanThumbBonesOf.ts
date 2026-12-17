import {
  AutoMovieCoreSolidVector,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanArmPrior,
  IAutoMovieHumanHandDigit,
  IAutoMovieHumanHandFinger,
  IAutoMovieHumanHandFrame,
  IAutoMovieHumanHandJoints,
  IAutoMovieHumanHandPosture,
  IAutoMovieHumanHandScales,
  IAutoMovieHumanThumbBones,
} from "@automovie/interface";

import { HUMAN_ARM_PRIOR_PRIOR } from "../../arm/arm-prior/HUMAN_ARM_PRIOR_PRIOR";
import type { IHumanHandTerminals } from "../../hand/hand-construction/IHumanHandTerminals";
import { humanHandPostureThumbRest } from "../../hand/hand-posture/humanHandPostureThumbRest";
import { humanHandDigitBonesOnBones } from "../hand-digit-bones/humanHandDigitBonesOnBones";
import { turnHumanDigitTowardPalm } from "../turnHumanDigitTowardPalm";

/**
 * Build the thumb's bones and skin law.
 *
 * @param d The thumb's law in the hand form's axes.
 * @param joints The hand's joints, left frame, mm.
 * @param hand The hand's solved scales, with the thumb length.
 * @param map The hand's map from the form's axes to the left frame.
 */
export function humanThumbBonesOf(
  d: IAutoMovieHumanHandDigit,
  joints: IAutoMovieHumanHandJoints,
  hand: IAutoMovieHumanHandScales,
  map: IAutoMovieHumanThumbBones.OfMap,
  terminals?: IHumanHandTerminals,
): IAutoMovieHumanHandFinger {
  const prior: IAutoMovieHumanArmPrior.IHandPrior =
    HUMAN_ARM_PRIOR_PRIOR.hand;
  const root: AutoMovieVector3Tuple = map(d.centre);
  const mcp: AutoMovieVector3Tuple = joints.mcps[0]!;
  const frame: IAutoMovieHumanHandFrame = joints.frame!;
  const lead: number = AutoMovieCoreSolidVector.norm(
    AutoMovieCoreSolidVector.sub(mcp, root),
  );
  const metacarpal: AutoMovieVector3Tuple =
    AutoMovieCoreVector3.normalizeTuple(
      AutoMovieCoreSolidVector.sub(mcp, joints.cmc),
    );

  // Each phalanx follows the bone before it, turned toward the palm by its
  // joint's resting flexion (`AutoMovieHumanHandPosture.thumbRest`), as a
  // finger's phalanges follow theirs.
  const rest: IAutoMovieHumanHandPosture.IThumbRestResult = humanHandPostureThumbRest();
  const d1: AutoMovieVector3Tuple = turnHumanDigitTowardPalm(
    metacarpal,
    frame.palmar,
    rest.mcp,
  );
  const d2: AutoMovieVector3Tuple = turnHumanDigitTowardPalm(
    d1,
    frame.palmar,
    rest.ip,
  );
  const p1: number = prior.thumbProximal * hand.thumb;

  const out: IAutoMovieHumanHandFinger = humanHandDigitBonesOnBones(
    d,
    root,
    [
      { direction: metacarpal, length: lead },
      { direction: d1, length: p1 },
      { direction: d2, length: hand.thumb - p1 },
    ],
    0,
    [lead, lead + p1],
    hand,
    terminals?.across,
    terminals?.nails?.[0],
  );
  return { ...out, external: hand.thumb };
}
