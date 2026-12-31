import { AutoMovieGeometrySolidVector } from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanBodyMeasures,
} from "@automovie/interface";

import { HUMAN_ARM_BONES_STYLION_WRIST } from "../arm/arm-bones/HUMAN_ARM_BONES_STYLION_WRIST";
import { readHumanJoint } from "../profile-loft/readHumanJoint";
import { HUMAN_KNUCKLE_PLACE } from "./HUMAN_KNUCKLE_PLACE";
import type { IHumanMeasurePlane } from "./IHumanMeasurePlane";
import type { IHumanMeasureStance } from "./IHumanMeasureStance";

type Bone = readonly [from: string, to: string];
type Stated<Name extends keyof IAutoMovieHumanBodyMeasures> = Pick<IAutoMovieHumanBodyMeasures, Name>;

const HUMERUS: Bone = ["UpperArm", "LowerArm"];
const FOREARM: Bone = ["LowerArm", "Hand"];
const THIGH: Bone = ["UpperLeg", "LowerLeg"];
const SHANK: Bone = ["LowerLeg", "Foot"];
const UP: AutoMovieVector3Tuple = [0, 1, 0];

const jointOf = (
  { joints, side = "left" }: IHumanMeasureStance,
  name: string,
): AutoMovieVector3Tuple => readHumanJoint(joints, side + name);

/** Across a bone, that far down from its upper joint in millimetres. */
function across(
  stance: IHumanMeasureStance,
  [from, to]: Bone,
  down: (long: number) => number,
): IHumanMeasurePlane {
  const start: AutoMovieVector3Tuple = jointOf(stance, from);
  const bone: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.sub(jointOf(stance, to), start);
  const normal: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.unit(bone)!;
  return { point: AutoMovieGeometrySolidVector.add(start, AutoMovieGeometrySolidVector.scale(normal, down(AutoMovieGeometrySolidVector.norm(bone)))), normal };
}

/** Level through a leg at a height over the floor. */
function level(
  stance: IHumanMeasureStance,
  height: number,
): IHumanMeasurePlane {
  const [hip, knee, ankle]: readonly AutoMovieVector3Tuple[] = [THIGH[0], THIGH[1], SHANK[1]].map(
    (name) => jointOf(stance, name),
  );
  const up: number = (stance.floor ?? 0) + height;
  const [from, to]: readonly [AutoMovieVector3Tuple, AutoMovieVector3Tuple] = up > knee![1]
    ? [hip!, knee!]
    : [knee!, ankle!];
  const share: number = (up - from[1]) / (to[1] - from[1]);
  return {
    point: AutoMovieGeometrySolidVector.combine([
      [1 - share, from],
      [share, to],
    ]),
    normal: UP,
  };
}

/** Height of the crotch over the floor. The inseam is counted from the ankle. */
const crotchOf = (stance: IHumanMeasureStance, inseam: number): number => jointOf(stance, SHANK[1])[1] - (stance.floor ??
  0) +
  inseam;

/**
 * Planes of the measures that are taken at a landmark. A form lays its section there, a fit and a reader read there, and none of them states
 * a height or a share of a bone of its own. `HUMAN_MEASURE_RANGES` has those that are taken at a greatest or a least section.
 */
export const HUMAN_MEASURE_PLANES = {
  /** Across the humerus at the height of the armpit under a hanging arm, however the arm is held. */
  axillaryArmCircumference: (
    stance: IHumanMeasureStance,
    { axillaHeight }: Stated<"axillaHeight">,
  ): IHumanMeasurePlane =>
    across(stance, HUMERUS, () => jointOf(stance, HUMERUS[0])[1] - (stance.floor ?? 0) - axillaHeight),
  upperArmCircumference: (stance: IHumanMeasureStance): IHumanMeasurePlane => across(stance, HUMERUS, (
    long,
  ) => long / 2),
  /** Over the olecranon, in the plane that halves the bend. */
  elbowCircumference: (stance: IHumanMeasureStance): IHumanMeasurePlane => {
    const [upper, lower]: readonly IHumanMeasurePlane[] = [HUMERUS, FOREARM].map((
      bone,
    ) => across(stance, bone, () => 0));
    return { point: lower!.point, normal: AutoMovieGeometrySolidVector.unit(AutoMovieGeometrySolidVector.add(upper!.normal, lower!.normal))! };
  },
  /** Over the tip of the radius. */
  wristCircumference: (stance: IHumanMeasureStance): IHumanMeasurePlane => across(stance, FOREARM, (
    long,
  ) => long - HUMAN_ARM_BONES_STYLION_WRIST),
  /** Across the heads of the four long bones of the palm, just under the webs (ANSUR II #55), and square to it. The line through the first and the last of them leans over the hand. */
  handCircumference: (stance: IHumanMeasureStance): IHumanMeasurePlane => {
    const [wrist, first, middle, last]: readonly AutoMovieVector3Tuple[] = ["Hand", "IndexProximal", "MiddleProximal", "LittleProximal"].map((
      name,
    ) => jointOf(stance, name));
    const line: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.sub(first!, last!);
    const bone: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.sub(middle!, wrist!);
    return { point: AutoMovieGeometrySolidVector.add(wrist!, AutoMovieGeometrySolidVector.scale(bone, HUMAN_KNUCKLE_PLACE)), normal: AutoMovieGeometrySolidVector.unit(AutoMovieGeometrySolidVector.cross(AutoMovieGeometrySolidVector.cross(line, bone), line))! };
  },
  /** Upright through the heads of the first and the fifth long bone of the foot (ANSUR II #7). */
  ballOfFootCircumference: (
    stance: IHumanMeasureStance,
  ): IHumanMeasurePlane => {
    const [first, last]: readonly AutoMovieVector3Tuple[] = ["HalluxProximal", "Toe5Proximal"].map((
      name,
    ) => jointOf(stance, name));
    const [x, , z]: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.sub(first!, last!);
    return { point: AutoMovieGeometrySolidVector.scale(AutoMovieGeometrySolidVector.add(first!, last!), 0.5), normal: AutoMovieGeometrySolidVector.unit(AutoMovieGeometrySolidVector.cross(UP, [x, 0, z]))! };
  },
  /** At the fold of the buttock, and no higher than the crotch, over which there is no single thigh to go round. */
  thighCircumference: (
    stance: IHumanMeasureStance,
    { glutealFurrowHeight, inseam }: Stated<"glutealFurrowHeight" | "inseam">,
  ): IHumanMeasurePlane =>
    level(stance, Math.min(glutealFurrowHeight, crotchOf(stance, inseam))),
  kneeCircumference: (
    stance: IHumanMeasureStance,
    { midpatellaHeight }: Stated<"midpatellaHeight">,
  ): IHumanMeasurePlane => level(stance, midpatellaHeight),
  bimalleolarBreadth: (stance: IHumanMeasureStance): IHumanMeasurePlane => ({ point: jointOf(stance, SHANK[1]), normal: UP }),
  inseam: (
    stance: IHumanMeasureStance,
    { inseam }: Stated<"inseam">,
  ): IHumanMeasurePlane => level(stance, crotchOf(stance, inseam)),
} as const;
