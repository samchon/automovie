import { AutoMovieCoreSolidVector } from "@automovie/core";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanArmPrior,
  IAutoMovieHumanFingerBones,
  IAutoMovieHumanHandDigit,
  IAutoMovieHumanHandFinger,
  IAutoMovieHumanHandFingerPosture,
  IAutoMovieHumanHandFrame,
  IAutoMovieHumanHandScales,
} from "@automovie/interface";

import { HUMAN_ARM_PRIOR_PRIOR } from "../../arm/arm-prior/HUMAN_ARM_PRIOR_PRIOR";
import type { IHumanHandTerminals } from "../../hand/hand-construction/IHumanHandTerminals";
import { humanHandJointsProximal } from "../../hand/hand-joints/humanHandJointsProximal";
import { humanHandDigitBonesOnBones } from "../hand-digit-bones/humanHandDigitBonesOnBones";
import { turnHumanDigitTowardPalm } from "../turnHumanDigitTowardPalm";

/**
 * Build a finger's bones and skin law.
 *
 * @param d The finger's law in the hand form's axes.
 * @param index Finger, 1 for the index to 4 for the little finger.
 * @param mcp Its knuckle, left frame, mm.
 * @param frame The hand's frame on its knuckles.
 * @param webs Its webs' crests, left frame, mm.
 * @param external Its web-to-tip length, given its web's distance from its knuckle, mm.
 * @param map The hand's map from the form's axes to the left frame.
 * @param hand The hand's solved scales.
 */
export function humanFingerBonesOf(
  d: IAutoMovieHumanHandDigit,
  index: number,
  mcp: AutoMovieVector3Tuple,
  frame: IAutoMovieHumanHandFrame,
  webs: readonly AutoMovieVector3Tuple[],
  external: IAutoMovieHumanFingerBones.OfExternal,
  map: IAutoMovieHumanFingerBones.OfMap,
  hand: IAutoMovieHumanHandScales,
  terminals?: IHumanHandTerminals,
): IAutoMovieHumanHandFinger {
  const prior: IAutoMovieHumanArmPrior.IHandPrior =
    HUMAN_ARM_PRIOR_PRIOR.hand;
  const posture: IAutoMovieHumanHandFingerPosture = prior.posture;
  const shares: readonly number[] = prior.joints[index - 1]!;

  // The three legs: each phalanx's direction follows the one before it by
  // the posture's joint angle, toward the palm.
  const d1: AutoMovieVector3Tuple = humanHandJointsProximal(index, frame);
  const d2: AutoMovieVector3Tuple = turnHumanDigitTowardPalm(
    d1,
    frame.palmar,
    posture.pip[index - 1]!,
  );
  const d3: AutoMovieVector3Tuple = turnHumanDigitTowardPalm(
    d2,
    frame.palmar,
    posture.dip[index - 1]!,
  );

  // The web is the datum of the finger's length and of its joints' shares,
  // the more distal of its webs along the proximal phalanx.
  const web: number = Math.max(
    ...webs.map((w: AutoMovieVector3Tuple): number =>
      AutoMovieCoreSolidVector.dot(
        AutoMovieCoreSolidVector.sub(w, mcp),
        d1,
      ),
    ),
  );
  const beyond: number = external(web);
  const length: number = web + beyond;
  const s1: number = web + shares[0]! * beyond;
  const s2: number = web + shares[1]! * beyond;
  const rootAt: number = Math.max(
    0,
    AutoMovieCoreSolidVector.dot(
      AutoMovieCoreSolidVector.sub(map(d.centre), mcp),
      d1,
    ),
  );

  const out: IAutoMovieHumanHandFinger = humanHandDigitBonesOnBones(
    d,
    mcp,
    [
      { direction: d1, length: s1 },
      { direction: d2, length: s2 - s1 },
      { direction: d3, length: length - s2 },
    ],
    rootAt,
    [s1, s2],
    hand,
    terminals?.across,
    terminals?.nails?.[index],
  );
  return {
    ...out,
    joints: [mcp, ...out.joints.slice(0, 2)],
    external: beyond,
  };
}
