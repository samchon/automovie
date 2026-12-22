import {
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
} from "@automovie/geometry";
import type {
  AutoMovieHumanSide,
  IAutoMovieCompilerFinding,
  IAutoMovieJointPose,
  IAutoMovieMotionHumanHand,
  IAutoMovieQuaternion as Rotation,
  IAutoMovieResult,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import { fingerWrap } from "../finger-closure/fingerWrap";
import { prepareClosingHand } from "../finger-closure/prepareClosingHand";
import { preparePinch } from "../finger-closure/preparePinch";
import { thumbWrap } from "../finger-closure/thumbWrap";
import { handSite } from "../human-goals/handSite";
import { digitChains } from "../human-hand/digitChains";
import { handPreset } from "../human-hand/handPreset";
import { motionFailure } from "../motion/motionFailure";
import { type IRig, rigSite } from "../performance/retainedRigs";
import type { IScoreClock } from "./IScoreClock";
import type { IScoreHand } from "./IScoreHand";

/** A half turn about Z, which keeps Z and reverses Y. */
const OPPOSED: Rotation = { x: 0, y: 0, z: 1, w: 0 };

/**
 * Prepare the fingers of a hand for the sites that it plays.
 *
 * On keys and open strings the relaxed hand lies along the surface with its
 * fingers bent down to it. A string is stopped on the neck from the other side:
 * the bent fingers press towards the thumb, as in a pinch, and the thumb stands
 * open behind the neck.
 */
export function prepareScoreHand(
  rig: IRig,
  side: AutoMovieHumanSide,
  contacts: readonly IScoreClock.IContact[],
): IAutoMovieResult<IScoreHand, IAutoMovieCompilerFinding, null> {
  let joints: readonly IAutoMovieJointPose[];
  let out: Rotation = Q.identity();
  if (contacts.some(({ fretSite }) => fretSite !== undefined)) {
    const measured = prepareClosingHand(rig, side);
    if (!measured.success) return measured;
    const { digits, knuckle } = measured.value;
    const pinch = preparePinch(measured.value);
    joints = [...digits].flatMap(([name, digit]) => name === "Index" ? pinch.index
      : name === "Thumb" ? thumbWrap(digit, knuckle)[1]! : fingerWrap(digit, 0.5)[1]!);
    out = Q.multiply(pinch.socket.rotation, OPPOSED);
  } else joints = Object.entries(handPreset(digitChains(side), "relaxed")).flatMap(([name, angles]) => {
    const bone = name as IAutoMovieJointPose["bone"];
    return angles && rig.parents.has(bone) ? [{ bone, flexion: angles[0], abduction: angles[1], twist: angles[2] }] : [];
  });
  const bones = rig.resolve?.({ skeleton: rig.skeleton?.id ?? "", root: null, joints: [...joints] });
  const wrist = bones?.[Index[`${side}Hand`]];
  if (!bones || !wrist) return motionFailure("motion.hand", "reference", side, "a posed hand",
    "The playing hand has no resolved skeleton.", [side]);
  const local = Rigid.prepareRelative(Rigid.bone(wrist));
  const tips = new Map<IAutoMovieMotionHumanHand.DigitSurface, Vector>();
  for (const { digit } of contacts) {
    if (tips.has(digit)) continue;
    const tip = rigSite(rig, bones, handSite(side, digit));
    if (!tip) return motionFailure("motion.hand", "reference", digit, "a measured tip", "The finger has no material site.", [side]);
    tips.set(digit, local(tip).position);
  }
  return { success: true, value: { joints, tips, out } };
}
