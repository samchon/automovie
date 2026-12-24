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
import type { QuadrupedChainOffsets } from "./QuadrupedChainOffsets";

/**
 * The range of every bar's joint, for an author who states none.
 *
 * Each species' own table gives its limb joints. The rest is borrowed from a dog
 * and a horse, as told below, for want of an open measurement of the other
 * species. An author who knows an animal's own range states it in the body's
 * `ranges`, which take the place of these joint by joint and axis by axis.
 *
 * The goniometric tables give included angles, which count from the bar above.
 * Every other range is the dm_control dog's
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
 * The trunk is the root. A limb's or a head's axis that nobody measured is locked
 * at rest, since the bones hold it near there:
 *
 * - The elbow, the carpus, the tarsus, both fetlocks, the head and the jaw are
 *   hinges in that dog. In a horse a ridge and groove and the collateral
 *   ligaments hold elbow and fetlock near one plane (Kaashoek et al. 2019, doi
 *   10.1002/jmor.20978). No range of what is left was found in an open text.
 * - Neither the upper arm nor a caudal bar twists in that dog. The head turns
 *   aside by its neck.
 *
 * The stifle is the exception. From full extension a horse's tibia turned 13
 * (3.7) degrees inward and 6 (2.7) degrees out to the side as it flexed, as mean
 * (standard deviation) of five specimens (He et al. 2023, doi
 * 10.2460/ajvr.22.10.0171), which finds the dog's and the sheep's alike. Each
 * bound is two standard deviations past the mean, as the goniometric tables'.
 *
 * About its own length an ear turns by half of the 180 degrees that a horse's can
 * (https://en.wikipedia.org/wiki/Horse), to either side of rest. No range was
 * found for the ears of another species, which take the horse's.
 *
 * The other ranges of the soft parts are estimates, for want of a published one,
 * from what the animal is seen to do. They are wide enough for that and end where
 * the part would enter the head:
 *
 * - A standing ear lies flat back and points flat ahead, each a quarter turn from
 *   the line of the head carried on past the poll, and five degrees more. Its own
 *   lean at rest divides the two unequally. Any other ear swings 120 degrees
 *   either way from its rest. Both swing as far inward and outward.
 * - The upper lip curls back until it stands square to its rest, as in flehmen,
 *   and hangs down by 20 degrees. It sweeps 20 degrees to either side and does not
 *   twist.
 *
 * @param angles The species' measured limb angles.
 * @param standing True where the ears stand up from the poll at rest.
 */
export function rangesQuadrupedJoints(
  angles: Readonly<IQuadrupedJointAngles>,
  standing: boolean,
): Readonly<
  Record<
    Exclude<AutoMovieArchetypeQuadrupedBody.Bone, "trunk">,
    IQuadrupedJointRanges
  >
> {
  const { scapula, fore, hind } = DOG_LIMB_SEGMENTS;
  const locked: IAutoMovieAngleRange = range(0, 0);
  const hinge = (
    flexion: IQuadrupedJointRanges["flexion"],
  ): IQuadrupedJointRanges => ({ flexion, abduction: locked, twist: locked });
  const caudal: IQuadrupedJointRanges = {
    flexion: range(-QUADRUPED_CAUDAL_LIMIT, QUADRUPED_CAUDAL_LIMIT),
    abduction: range(-50, 50),
    twist: locked,
  };
  const ear: IQuadrupedJointRanges = {
    // Read against a head that hangs straight down with its ears straight up.
    flexion: standing
      ? about(range(-95, 95), { ahead: 0, down: -1 }, { ahead: 0, down: 1 })
      : range(-120, 120),
    abduction: range(-120, 120),
    twist: range(-90, 90),
  };
  const blade: IAutoMovieModelJointLimit = about(range(-30, 30), scapula);
  const shoulder: IAutoMovieModelJointLimit =
    angles.shoulder === undefined
      ? about(range(-40, 60), fore.offsets[0], scapula)
      : included(angles.shoulder);
  const elbow: IQuadrupedJointRanges = hinge(included(angles.elbow));
  const carpus: IQuadrupedJointRanges = hinge(included(angles.carpus));
  const foreFetlock: IQuadrupedJointRanges = hinge(
    angles.foreFetlock === undefined
      ? about(range(-15, 100), fore.offsets[3], fore.offsets[2])
      : included(angles.foreFetlock),
  );
  const hip: IAutoMovieModelJointLimit = about(
    range(-130, 60),
    hind.offsets[0],
  );
  const inward: number = 13 + 2 * 3.7;
  const outward: number = 6 + 2 * 2.7;
  const tarsus: IQuadrupedJointRanges = hinge(included(angles.tarsus));
  const hindFetlock: IQuadrupedJointRanges = hinge(
    angles.hindFetlock === undefined
      ? about(range(-15, 70), hind.offsets[3], hind.offsets[2])
      : included(angles.hindFetlock),
  );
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
    head: hinge(range(-30, 15)),
    jaw: hinge(range(-15, 20)),
    lip: {
      flexion: range(-90, 20),
      abduction: range(-20, 20),
      twist: locked,
    },
    leftEar: ear,
    rightEar: ear,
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
    leftForeHumerus: {
      flexion: shoulder,
      abduction: range(-30, 15),
      twist: locked,
    },
    rightForeHumerus: {
      flexion: shoulder,
      abduction: range(-15, 30),
      twist: locked,
    },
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
    leftHindTibia: {
      flexion: included(angles.stifle),
      abduction: range(-outward, 0),
      twist: range(0, inward),
    },
    rightHindTibia: {
      flexion: included(angles.stifle),
      abduction: range(0, outward),
      twist: range(-inward, 0),
    },
    leftHindCannon: tarsus,
    rightHindCannon: tarsus,
    leftHindPastern: hindFetlock,
    rightHindPastern: hindFetlock,
  };
}

/**
 * A goniometric included angle as the turn from the bar above. It is 180 degrees
 * where the two run straight on, and positive flexion closes the limb's back.
 */
function included({
  side,
  flexion,
  extension,
}: Readonly<IQuadrupedIncludedAngles>): IAutoMovieModelJointLimit {
  return {
    from: "above",
    ...(side === "caudal"
      ? range(180 - extension, 180 - flexion)
      : range(flexion - 180, extension - 180)),
  };
}

/**
 * A range that another rig states about its own rest, from the bar above, or from
 * straight down where that rig swings the bar against the trunk.
 *
 * @param bar The bar at that rig's rest, seen from the side.
 * @param above The bar above it there.
 */
function about(
  { min, max }: IAutoMovieAngleRange,
  bar: QuadrupedChainOffsets[number],
  above?: QuadrupedChainOffsets[number],
): IAutoMovieModelJointLimit {
  const lean = ({ ahead, down }: QuadrupedChainOffsets[number]): number =>
    Math.atan2(ahead, down) * (180 / Math.PI);
  const rest: number = (above === undefined ? 0 : lean(above)) - lean(bar);
  return {
    from: above === undefined ? { x: 0, y: -1, z: 0 } : "above",
    min: min + rest,
    max: max + rest,
  };
}

/** A stated range of degrees. */
function range(min: number, max: number): IAutoMovieAngleRange {
  return { min, max };
}
