import { AutoMovieEngineSolidVector } from "@automovie/engine";

import { turnHumanDigitTowardPalm } from "../turnHumanDigitTowardPalm";
import type { AutoMovieVector3Tuple, IAutoMovieHumanArmPrior, IAutoMovieHumanFingerBones, IAutoMovieHumanHandDigit, IAutoMovieHumanHandFinger, IAutoMovieHumanHandFingerPosture, IAutoMovieHumanHandFrame, IAutoMovieHumanHandScales } from "@automovie/interface";
import { AutoMovieHumanArmPrior } from "../../../generation/AutoMovieHumanArmPrior";
import { AutoMovieHumanHandDigitBones } from "../../../generation/AutoMovieHumanHandDigitBones";
import { AutoMovieHumanHandJoints } from "../../../generation/AutoMovieHumanHandJoints";

export function of(
  d: IAutoMovieHumanHandDigit,
  index: number,
  mcp: AutoMovieVector3Tuple,
  frame: IAutoMovieHumanHandFrame,
  webs: readonly AutoMovieVector3Tuple[],
  external: IAutoMovieHumanFingerBones.OfExternal,
  map: IAutoMovieHumanFingerBones.OfMap,
  hand: IAutoMovieHumanHandScales,
): IAutoMovieHumanHandFinger {
  const prior: IAutoMovieHumanArmPrior.IHandPrior =
    AutoMovieHumanArmPrior.PRIOR.hand;
  const posture: IAutoMovieHumanHandFingerPosture = prior.posture;
  const shares: readonly number[] = prior.joints[index - 1]!;

  // The three legs: each phalanx's direction follows the one before it by
  // the posture's joint angle, toward the palm.
  const d1: AutoMovieVector3Tuple = AutoMovieHumanHandJoints.proximal(
    index,
    frame,
  );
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
      AutoMovieEngineSolidVector.dot(
        AutoMovieEngineSolidVector.sub(w, mcp),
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
    AutoMovieEngineSolidVector.dot(
      AutoMovieEngineSolidVector.sub(map(d.centre), mcp),
      d1,
    ),
  );

  const out: IAutoMovieHumanHandFinger = AutoMovieHumanHandDigitBones.onBones(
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
  );
  return {
    ...out,
    joints: [mcp, ...out.joints.slice(0, 2)],
    external: beyond,
  };
}
