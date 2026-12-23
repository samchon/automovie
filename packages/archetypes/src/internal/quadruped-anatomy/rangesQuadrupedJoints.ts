import type {
  IAutoMovieAngleRange,
  IAutoMovieModelJointLimit,
} from "@automovie/interface";

import type { AutoMovieArchetypeQuadrupedBody } from "../../models/animals/domestic/AutoMovieArchetypeQuadrupedBody";
import { DOG_LIMB_SEGMENTS } from "./DOG_LIMB_SEGMENTS";
import type { IQuadrupedIncludedAngles } from "./IQuadrupedIncludedAngles";
import type { IQuadrupedJointAngles } from "./IQuadrupedJointAngles";
import type { IQuadrupedJointRanges } from "./IQuadrupedJointRanges";
import { QUADRUPED_CAUDAL_LIMIT } from "./QUADRUPED_CAUDAL_LIMIT";

/**
 * The measured range of every bar's joint.
 *
 * The goniometric tables give included angles, which the compiler reads against
 * the bars' rest directions. Every other range is the dm_control dog's
 * (`dm_control/suite/dog.xml`, Apache-2.0), the one open four-legged rig that
 * declares a range on every joint, stated with the directions of that dog's
 * zero pose that the range is measured about. A coarse axial bar stands for a
 * chain of that dog's vertebrae and takes the chain's total: four extending,
 * four bending and three twisting joints in the loin and in the neck, and a
 * third of eleven extending and ten bending joints in each caudal bar.
 *
 * The species' tables say which limb joints have none of their own. For the
 * scapula, trunk, neck, head and tail of a cat, camel, ox or deer no range was
 * found that these bars can take. A cat's back has been measured (doi
 * 10.1007/s002210050348), but its open abstract states no total for the loin. A
 * goat's neck has been turned only between its second and fifth vertebrae at a
 * set torque (doi 10.1186/s13018-023-03896-1), which is no end of its travel.
 *
 * The trunk is the root. The lip and the ears have no measured joint and turn
 * freely.
 */
export function rangesQuadrupedJoints(
  angles: Readonly<IQuadrupedJointAngles>,
): Readonly<
  Partial<Record<AutoMovieArchetypeQuadrupedBody.Bone, IQuadrupedJointRanges>>
> {
  const { scapula, fore, hind } = DOG_LIMB_SEGMENTS;
  const caudal: IQuadrupedJointRanges = {
    flexion: range(-QUADRUPED_CAUDAL_LIMIT, QUADRUPED_CAUDAL_LIMIT),
    abduction: range(-50, 50),
  };
  const blade: IAutoMovieModelJointLimit = {
    type: "rig",
    range: range(-30, 30),
    bone: scapula,
  };
  const shoulder: IAutoMovieModelJointLimit =
    angles.shoulder === undefined
      ? {
          type: "rig",
          range: range(-40, 60),
          bone: fore.offsets[0],
          parent: scapula,
        }
      : included(angles.shoulder);
  const elbow: IQuadrupedJointRanges = {
    flexion: included(angles.elbow),
  };
  const carpus: IQuadrupedJointRanges = {
    flexion: included(angles.carpus),
  };
  const foreFetlock: IQuadrupedJointRanges = {
    flexion:
      angles.foreFetlock === undefined
        ? {
            type: "rig",
            range: range(-15, 100),
            bone: fore.offsets[3],
            parent: fore.offsets[2],
          }
        : included(angles.foreFetlock),
  };
  const hip: IAutoMovieModelJointLimit = {
    type: "rig",
    range: range(-130, 60),
    bone: hind.offsets[0],
  };
  const stifle: IQuadrupedJointRanges = {
    flexion: included(angles.stifle),
  };
  const tarsus: IQuadrupedJointRanges = {
    flexion: included(angles.tarsus),
  };
  const hindFetlock: IQuadrupedJointRanges = {
    flexion:
      angles.hindFetlock === undefined
        ? {
            type: "rig",
            range: range(-15, 70),
            bone: hind.offsets[3],
            parent: hind.offsets[2],
          }
        : included(angles.hindFetlock),
  };
  return {
    hindquarters: {
      flexion: range(-98, 98),
      abduction: range(-84, 84),
      twist: range(-49, 49),
    },
    neck: {
      flexion: range(-70, 180),
      abduction: range(-140, 140),
      twist: range(-70, 70),
    },
    head: { flexion: range(-30, 15) },
    jaw: { flexion: range(-15, 20) },
    tail: caudal,
    tailMiddle: caudal,
    tailTip: caudal,
    leftForeScapula: {
      flexion: blade,
      abduction: range(-20, 15),
      twist: range(-35, 15),
    },
    rightForeScapula: {
      flexion: blade,
      abduction: range(-15, 20),
      twist: range(-15, 35),
    },
    leftForeHumerus: { flexion: shoulder, abduction: range(-30, 15) },
    rightForeHumerus: { flexion: shoulder, abduction: range(-15, 30) },
    leftForeRadius: elbow,
    rightForeRadius: elbow,
    leftForeCannon: carpus,
    rightForeCannon: carpus,
    leftForePastern: foreFetlock,
    rightForePastern: foreFetlock,
    leftHindFemur: {
      flexion: hip,
      abduction: range(-90, 30),
      twist: range(-20, 20),
    },
    rightHindFemur: {
      flexion: hip,
      abduction: range(-30, 90),
      twist: range(-20, 20),
    },
    leftHindTibia: stifle,
    rightHindTibia: stifle,
    leftHindCannon: tarsus,
    rightHindCannon: tarsus,
    leftHindPastern: hindFetlock,
    rightHindPastern: hindFetlock,
  };
}

/** A goniometric included angle, read by the compiler against the rest bars. */
function included(
  angles: Readonly<IQuadrupedIncludedAngles>,
): IAutoMovieModelJointLimit {
  return { type: "included", ...angles };
}

/** A stated range of degrees. */
function range(min: number, max: number): IAutoMovieAngleRange {
  return { min, max };
}
