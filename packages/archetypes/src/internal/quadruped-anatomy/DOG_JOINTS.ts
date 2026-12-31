import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelJointLimit,
} from "@automovie/interface";

import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { CANINE_JOINT_ANGLES } from "./CANINE_JOINT_ANGLES";
import { DOG_LIMB_SEGMENTS } from "./DOG_LIMB_SEGMENTS";
import type { IQuadrupedJointRanges } from "./IQuadrupedJointRanges";
import { QUADRUPED_TAIL } from "./QUADRUPED_TAIL";
import type { QuadrupedChainOffsets } from "./QuadrupedChainOffsets";
import type { QuadrupedJoints } from "./QuadrupedJoints";
import { includedQuadrupedRange } from "./includedQuadrupedRange";

/** A stated range of degrees. */
type Range = IQuadrupedJointRanges["abduction"];
const range = (least: Range["least"], most: Range["most"]): Range => ({
  least,
  most,
});

/** An axis that nobody measured, held at rest since the bones hold it near there. */
const LOCKED: Range = range(0, 0);

/** A joint that bends in one plane. */
const hinge = (
  flexion: IQuadrupedJointRanges["flexion"],
): IQuadrupedJointRanges => ({ flexion, abduction: LOCKED, twist: LOCKED });

/** A range that a rig states about its own rest, where that rig swings the bar against the trunk. */
const about = (
  { least, most }: Range,
  { ahead, down }: QuadrupedChainOffsets[number],
): IAutoMovieModelDeclaration.IBind<IAutoMovieModelJointLimit, never> => ({
  from: { x: 0, y: scaled<never>(-1, down), z: ahead },
  least,
  most,
});

/** A range that a rig states about its own rest, at which a bar stands `rest` degrees from the bar above. */
const past = (
  { least, most }: Range,
  rest: number,
): IAutoMovieModelDeclaration.IBind<IAutoMovieModelJointLimit, never> => ({
  from: "above",
  least: sum(least, rest),
  most: sum(most, rest),
});

const { scapula, hind } = DOG_LIMB_SEGMENTS;

/**
 * Degrees that a bar of the dm_control dog stands behind the bar above it at the zero pose
 * of `DOG_LIMB_SEGMENTS`, seen from the side.
 */
const RESTS = {
  humerus: 49.01,
  forePastern: -21.37,
  hindPastern: -45.38,
} as const;

/**
 * What each joint of a dog allows. Another kind of animal borrows the rows that
 * nobody measured on it, and an author who knows an animal's own range states it
 * in the body's `angles` or `ranges`, axis by axis.
 *
 * The elbow, the carpus, the stifle and the tarsus bend by `CANINE_JOINT_ANGLES`.
 * Every other row is that of the dm_control dog, the one open four-legged rig
 * that declares a range on every joint, stated with the directions of that dog's
 * zero pose that the range is measured about. A coarse axial bar stands for a
 * chain of that dog's vertebrae and takes the chain's total: four extending,
 * four bending and three twisting joints in the loin and in the neck, and an
 * equal share of eleven extending and ten bending joints in each caudal bar.
 *
 * No range that these bars can take was found for the scapula, trunk, neck, head
 * and tail of a cat, camel, ox or deer. A cat's back has been measured (doi
 * 10.1007/s002210050348), but its open abstract states no total for the loin. A
 * goat's neck has been turned only between its second and fifth vertebrae at a
 * set torque (doi 10.1186/s13018-023-03896-1), which is no end of its travel.
 *
 * A limb's or a head's axis that nobody measured is locked at rest:
 *
 * - The elbow, the carpus, the tarsus, both fetlocks, the head and the jaw are
 *   hinges in that dog. In a horse a ridge and groove and the collateral
 *   ligaments hold elbow and fetlock near one plane (Kaashoek et al. 2019, doi
 *   10.1002/jmor.20978). No range of what is left was found in an open text, but for
 *   the turn aside of a horse's fore digit, which `EQUID_JOINTS` states.
 * - Neither the upper arm nor a caudal bar twists in that dog. The head turns
 *   aside by its neck.
 *
 * Three rows are a horse's, which no dog's was found for:
 *
 * - The stifle turns aside. From full extension a horse's tibia turned 13 (3.7)
 *   degrees inward and 6 (2.7) degrees out to the side as it flexed, as mean
 *   (standard deviation) of five specimens (He et al. 2023, doi
 *   10.2460/ajvr.22.10.0171), which finds the dog's and the sheep's alike. Each
 *   bound is two standard deviations past the mean.
 * - About its own length an ear turns by half of the 180 degrees that a horse's
 *   can (https://en.wikipedia.org/wiki/Horse), to either side of rest.
 * - The upper lip curls back until it stands square to its rest, as in flehmen.
 *
 * The other ranges of the soft parts are estimates from what the animal is seen
 * to do. They are wide enough for that and end where the part would enter the
 * head:
 *
 * - A standing ear lies flat back and points flat ahead, each a quarter turn from
 *   the line of the head carried on past the poll, and five degrees more. Its own
 *   lean at rest divides the two unequally. Any other ear swings 120 degrees
 *   either way from its rest. Both swing as far inward and outward.
 * - The upper lip hangs down by 20 degrees, sweeps 20 degrees to either side and
 *   does not twist.
 *
 * @reference [dm_control](https://github.com/google-deepmind/dm_control): the joints of its
 *   dog
 */
export const DOG_JOINTS: QuadrupedJoints = {
  loin: {
    flexion: range(-98, 98),
    abduction: range(-84, 84),
    twist: range(-49, 49),
  },
  neck: {
    flexion: range(-70, 180),
    abduction: range(-140, 140),
    twist: range(-70, 70),
  },
  head: hinge(range(-30, 15)),
  jaw: hinge(range(-15, 20)),
  lip: {
    flexion: range(-90, 20),
    abduction: range(-20, 20),
    twist: LOCKED,
  },
  ear: {
    // Read against a head that hangs straight down with its ears straight up.
    flexion: past(range(-95, 95), -180),
    abduction: range(-120, 120),
    twist: range(-90, 90),
  },
  hangingEar: {
    flexion: range(-120, 120),
    abduction: range(-120, 120),
    twist: range(-90, 90),
  },
  tail: {
    flexion: range(
      { operator: "/", left: scaled(-15, 11), right: QUADRUPED_TAIL.length },
      { operator: "/", left: scaled(15, 11), right: QUADRUPED_TAIL.length },
    ),
    abduction: range(-50, 50),
    twist: LOCKED,
  },
  scapula: {
    flexion: about(range(-30, 30), scapula),
    abduction: range(-20, 15),
    twist: range(-35, 15),
  },
  shoulder: {
    flexion: past(range(-40, 60), RESTS.humerus),
    abduction: range(-30, 15),
    twist: LOCKED,
  },
  elbow: hinge(includedQuadrupedRange(CANINE_JOINT_ANGLES.elbow)),
  carpus: hinge(includedQuadrupedRange(CANINE_JOINT_ANGLES.carpus)),
  foreFetlock: hinge(past(range(-15, 100), RESTS.forePastern)),
  hip: {
    flexion: about(range(-130, 60), hind.offsets[0]),
    abduction: range(-90, 30),
    twist: range(-20, 20),
  },
  stifle: {
    flexion: includedQuadrupedRange(CANINE_JOINT_ANGLES.stifle),
    abduction: range(scaled(-1, sum(6, scaled(2, 2.7))), 0),
    twist: range(0, sum(13, scaled(2, 3.7))),
  },
  tarsus: hinge(includedQuadrupedRange(CANINE_JOINT_ANGLES.tarsus)),
  hindFetlock: hinge(past(range(-15, 70), RESTS.hindPastern)),
};
