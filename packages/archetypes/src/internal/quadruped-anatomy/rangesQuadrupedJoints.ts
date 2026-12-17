import type { IAutoMovieAngleRange } from "@automovie/interface";

import type { AutoMovieArchetypeQuadrupedBody } from "../../animals/domestic/AutoMovieArchetypeQuadrupedBody";
import { DOG_LIMB_SEGMENTS } from "./DOG_LIMB_SEGMENTS";
import type { IQuadrupedIncludedAngles } from "./IQuadrupedIncludedAngles";
import type { IQuadrupedJointAngles } from "./IQuadrupedJointAngles";
import type { IQuadrupedJointRanges } from "./IQuadrupedJointRanges";
import type { IQuadrupedProportionsStance } from "./IQuadrupedProportionsStance";
import { QUADRUPED_CAUDAL_LIMIT } from "./QUADRUPED_CAUDAL_LIMIT";
import { QUADRUPED_SCAPULA_SLOPE } from "./QUADRUPED_SCAPULA_SLOPE";

/**
 * The measured range of every bar's joint, as offsets from this stance.
 *
 * The goniometric tables give included angles. Every other range is the
 * dm_control dog's (`dm_control/suite/dog.xml`, Apache-2.0), the one open
 * four-legged rig that declares a range on every joint, moved from its zero
 * pose to the stance. A coarse axial bar stands for a chain of that dog's
 * vertebrae and takes the chain's total: four extending, four bending and three
 * twisting joints in the loin and in the neck, and a third of eleven extending
 * and ten bending joints in each caudal bar.
 *
 * The trunk is the root. The lip and the ears have no measured joint and turn
 * freely.
 */
export function rangesQuadrupedJoints(
  stance: Readonly<IQuadrupedProportionsStance>,
  angles: Readonly<IQuadrupedJointAngles>,
): Readonly<
  Partial<Record<AutoMovieArchetypeQuadrupedBody.Bone, IQuadrupedJointRanges>>
> {
  const [humerus, radius, foreCannon, forePastern] = stance.fore;
  const [femur, tibia, hindCannon, hindPastern] = stance.hind;
  const { scapula, fore, hind } = DOG_LIMB_SEGMENTS;
  const caudal: IQuadrupedJointRanges = {
    flexion: range(-QUADRUPED_CAUDAL_LIMIT, QUADRUPED_CAUDAL_LIMIT),
    abduction: range(-50, 50),
  };
  const blade: number = QUADRUPED_SCAPULA_SLOPE - scapula;
  const shoulder: IAutoMovieAngleRange = moved(
    [-40, 60],
    humerus - QUADRUPED_SCAPULA_SLOPE - (fore.angles[0] - scapula),
  );
  const elbow: IQuadrupedJointRanges = {
    flexion: included(angles.elbow, radius - humerus),
  };
  const carpus: IQuadrupedJointRanges = {
    flexion: included(angles.carpus, foreCannon - radius),
  };
  const foreFetlock: IQuadrupedJointRanges = {
    flexion:
      angles.foreFetlock === undefined
        ? moved(
            [-15, 100],
            forePastern - foreCannon - (fore.angles[3] - fore.angles[2]),
          )
        : included(angles.foreFetlock, forePastern - foreCannon),
  };
  const hip: IAutoMovieAngleRange = moved([-130, 60], femur - hind.angles[0]);
  const stifle: IQuadrupedJointRanges = {
    flexion: included(angles.stifle, tibia - femur),
  };
  const tarsus: IQuadrupedJointRanges = {
    flexion: included(angles.tarsus, hindCannon - tibia),
  };
  const hindFetlock: IQuadrupedJointRanges = {
    flexion:
      angles.hindFetlock === undefined
        ? moved(
            [-15, 70],
            hindPastern - hindCannon - (hind.angles[3] - hind.angles[2]),
          )
        : included(angles.hindFetlock, hindPastern - hindCannon),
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
      flexion: moved([-30, 30], blade),
      abduction: range(-20, 15),
      twist: range(-35, 15),
    },
    rightForeScapula: {
      flexion: moved([-30, 30], blade),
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

/** The dog's range moved by how far the stance lies from its zero pose. */
function moved(
  [minimum, maximum]: readonly [number, number],
  offset: number,
): IAutoMovieAngleRange {
  return range(minimum + offset, maximum + offset);
}

/**
 * Included angles as offsets from rest, where the bar stands `bend` degrees
 * farther forward than the one above it.
 */
function included(
  { side, flexion, extension }: Readonly<IQuadrupedIncludedAngles>,
  bend: number,
): IAutoMovieAngleRange {
  return side === "caudal"
    ? range(
        extension === undefined ? -180 : 180 + bend - extension,
        180 + bend - flexion,
      )
    : range(
        flexion - 180 + bend,
        extension === undefined ? 180 : extension - 180 + bend,
      );
}

/**
 * A range about rest. A side that does not reach the rest is unmeasured for this
 * animal and opens to the whole circle.
 */
function range(minimum: number, maximum: number): IAutoMovieAngleRange {
  return {
    min: minimum > 0 ? -180 : Math.max(-180, minimum),
    max: maximum < 0 ? 180 : Math.min(180, maximum),
  };
}
