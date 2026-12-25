import type {
  IAutoMovieModelJointLimit,
  IAutoMovieRigRange,
} from "@automovie/interface";

import { AutoMovieArchetypeQuadrupedBody } from "../../models/animals/domestic/AutoMovieArchetypeQuadrupedBody";
import { CANINE_JOINT_ANGLES } from "./CANINE_JOINT_ANGLES";
import { DOG_LIMB_SEGMENTS } from "./DOG_LIMB_SEGMENTS";
import type { IQuadrupedJointRanges } from "./IQuadrupedJointRanges";
import type { QuadrupedChainOffsets } from "./QuadrupedChainOffsets";
import type { QuadrupedJoints } from "./QuadrupedJoints";
import { includedQuadrupedRange as included } from "./includedQuadrupedRange";

/** A stated range of degrees. */
const range = (least: number, most: number): IAutoMovieRigRange => ({ least, most });

/** An axis that nobody measured, held at rest since the bones hold it near there. */
const LOCKED: IAutoMovieRigRange = range(0, 0);

/** A joint that bends in one plane. */
const hinge = (
  flexion: IQuadrupedJointRanges["flexion"],
): IQuadrupedJointRanges => ({ flexion, abduction: LOCKED, twist: LOCKED });

/**
 * A range that a rig states about its own rest, from the bar above, or from
 * straight down where that rig swings the bar against the trunk. A bar is seen
 * from the side, as that rig rests.
 */
const about = (
  { least, most }: IAutoMovieRigRange,
  bar: QuadrupedChainOffsets[number],
  above?: QuadrupedChainOffsets[number],
): IAutoMovieModelJointLimit => {
  const lean = ({ ahead, down }: QuadrupedChainOffsets[number]): number =>
    Math.atan2(ahead, down) * (180 / Math.PI);
  const rest: number = (above === undefined ? 0 : lean(above)) - lean(bar);
  return {
    from: above === undefined ? { x: 0, y: -1, z: 0 } : "above",
    least: least + rest,
    most: most + rest,
  };
};

const { scapula, fore, hind } = DOG_LIMB_SEGMENTS;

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
 *   10.1002/jmor.20978). No range of what is left was found in an open text.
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
    flexion: about(range(-95, 95), { ahead: 0, down: -1 }, { ahead: 0, down: 1 }),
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
      (-15 * 11) / AutoMovieArchetypeQuadrupedBody.TAIL.length,
      (15 * 11) / AutoMovieArchetypeQuadrupedBody.TAIL.length,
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
    flexion: about(range(-40, 60), fore.offsets[0], scapula),
    abduction: range(-30, 15),
    twist: LOCKED,
  },
  elbow: hinge(included(CANINE_JOINT_ANGLES.elbow)),
  carpus: hinge(included(CANINE_JOINT_ANGLES.carpus)),
  foreFetlock: hinge(about(range(-15, 100), fore.offsets[3], fore.offsets[2])),
  hip: {
    flexion: about(range(-130, 60), hind.offsets[0]),
    abduction: range(-90, 30),
    twist: range(-20, 20),
  },
  stifle: {
    flexion: included(CANINE_JOINT_ANGLES.stifle),
    abduction: range(-(6 + 2 * 2.7), 0),
    twist: range(0, 13 + 2 * 3.7),
  },
  tarsus: hinge(included(CANINE_JOINT_ANGLES.tarsus)),
  hindFetlock: hinge(about(range(-15, 70), hind.offsets[3], hind.offsets[2])),
};
