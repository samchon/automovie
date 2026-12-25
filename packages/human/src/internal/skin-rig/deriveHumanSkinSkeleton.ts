import {
  AutoMovieGeometryMath,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryRigidTransform,
} from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanEyeTurn,
  IAutoMovieHumanJointRange,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IAutoMovieHumanSegmentFrame } from "../../typings/IAutoMovieHumanSegmentFrame";
import { HUMAN_EYE_LIMIT } from "../eye-rig/HUMAN_EYE_LIMIT";
import { DEFAULT_HUMANOID_FOLLOWS } from "../humanoid-rom/DEFAULT_HUMANOID_FOLLOWS";
import type { IHumanJointAxes } from "../humanoid-rom/IHumanJointAxes";
import type { IHumanJointLimits } from "../humanoid-rom/IHumanJointLimits";
import { humanJointLimits } from "../humanoid-rom/humanJointLimits";
import { settleHumanFollows } from "../humanoid-rom/settleHumanFollows";
import { HUMAN_SKIN_FACE_AXES } from "./HUMAN_SKIN_FACE_AXES";
import type { IHumanBone } from "./IHumanBone";
import type { IHumanDerivedSkinRig } from "./IHumanDerivedSkinRig";
import type { IHumanJawRig } from "./IHumanJawRig";
import type { IRegisteredHumanConstruction } from "./IRegisteredHumanConstruction";
import type { IRegisteredHumanSkinRig } from "./IRegisteredHumanSkinRig";
import { humanJawConstraint } from "./humanJawConstraint";

/**
 * Turn each joint of a registered skin as its segment lies in the bind.
 *
 * The registered rig gives the bones, their parents and their places. Each bone
 * takes the axes of its segment frame, and the jaw and the eyes, which have no
 * segment, stay parallel to the figure: +X forward, +Y up, +Z right.
 *
 * A bone moves within the limits of this person, which motion reads too. The
 * jaw and the eyes keep the ranges of this person, and the root is free. The
 * clinical axes of every other joint come from the performance
 * (`alignHumanSkinJoints`).
 *
 * @param registered The rig of the registered skin.
 * @param frames Segment frames of the midline and the right side, and of the left side.
 * @param jaw The jaw's joint and channels.
 * @param eyeTurn How far this person's eyes turn, degrees.
 * @param jointRanges Joints of this person that go otherwise than usual.
 */
export function deriveHumanSkinSkeleton(
  { skeleton, jointPositions }: Pick<IRegisteredHumanSkinRig, "skeleton" | "jointPositions">,
  { frames, leftFrames }: Pick<IRegisteredHumanConstruction, "frames" | "leftFrames">,
  jaw: IHumanJawRig,
  eyeTurn?: IAutoMovieHumanEyeTurn,
  jointRanges?: readonly IAutoMovieHumanJointRange[],
): IHumanDerivedSkinRig {
  const placeOf = (bone: string): IAutoMovieVector3 | undefined => {
    const place: AutoMovieVector3Tuple | undefined = jointPositions.get(bone);
    return place && { x: place[0], y: place[1], z: place[2] };
  };
  const { down, up, outer, inner }: Required<IAutoMovieHumanEyeTurn> = { ...HUMAN_EYE_LIMIT, ...eyeTurn };
  // Positive twist turns either eye to the left, which is out for the left one.
  const own: ReadonlyMap<string, IHumanJointLimits> = new Map([
    ["hips", { flexion: WHOLE, abduction: WHOLE, twist: WHOLE }],
    ["jaw", humanJawConstraint(jaw)],
    ["leftEye", { flexion: { min: -up, max: down }, abduction: null, twist: { min: -inner, max: outer } }],
    ["rightEye", { flexion: { min: -up, max: down }, abduction: null, twist: { min: -outer, max: inner } }],
  ]);

  const limits: Readonly<Partial<Record<string, IHumanJointLimits>>> = humanJointLimits(jointRanges);
  const worlds: Map<string, IAutoMovieRigidTransform> = new Map();
  const jointAxes: Partial<Record<string, IHumanJointAxes>> = {};
  const bones: IHumanBone[] = skeleton.bones.map(({ bone, parent }): IHumanBone => {
    const position: IAutoMovieVector3 | undefined = placeOf(bone);
    const constraint: IHumanJointLimits | undefined = own.get(bone) ?? limits[bone];
    if (position === undefined || constraint === undefined)
      throw new Error(`The registered skin has no place or no limits for ${bone}.`);
    const world: IAutoMovieRigidTransform = { position, rotation: turnOf(bone, frames, leftFrames) };
    worlds.set(bone, world);
    const rest: IAutoMovieRigidTransform = parent === null
      ? world
      : AutoMovieGeometryRigidTransform.prepareRelative(worlds.get(parent)!)(world);
    const axes: IHumanJointAxes | undefined = AXES[bone];
    if (axes) jointAxes[bone] = axes;
    return {
      bone, parent, constraint,
      rest: { translation: rest.position, rotation: rest.rotation, scale: { x: 1, y: 1, z: 1 } },
      ...(axes && { axes }),
    };
  });
  return {
    skeleton: {
      id: skeleton.id,
      bones,
      // The skin is bound with its arms a little raised, and rests as bound.
      follows: settleHumanFollows(DEFAULT_HUMANOID_FOLLOWS, placeOf),
    },
    jointAxes,
    restFrames: {},
    jointPositions,
  };
}

/** The attitude of a bone's segment in the figure. */
function turnOf(
  bone: string,
  frames: ReadonlyMap<string, IAutoMovieHumanSegmentFrame>,
  leftFrames: ReadonlyMap<string, IAutoMovieHumanSegmentFrame>,
): IAutoMovieQuaternion {
  if (FACE.has(bone)) return AutoMovieGeometryQuaternion.identity();
  const left: boolean = bone.startsWith("left");
  const segment: string | undefined = SEGMENTS.get(bone.replace(/^(left|right)/u, ""));
  const frame: IAutoMovieHumanSegmentFrame | undefined =
    segment === undefined ? undefined : (left ? leftFrames : frames).get(segment);
  if (frame === undefined)
    throw new Error(`The registered skin has no segment frame for ${bone}.`);
  const [x, y, z]: IAutoMovieHumanSegmentFrame["axes"] = frame.axes;
  return AutoMovieGeometryMath.quaternionFromBasis(
    { x: x[0], y: x[1], z: x[2] },
    { x: y[0], y: y[1], z: y[2] },
    { x: z[0], y: z[1], z: z[2] },
  );
}

const WHOLE: { readonly min: number; readonly max: number } = { min: -180, max: 180 };

/** The bones that no segment frame turns. */
const FACE: ReadonlySet<string> = new Set(Object.keys(HUMAN_SKIN_FACE_AXES));

/** Axes of the joints that keep their own: the root and the face. */
const AXES: Readonly<Partial<Record<string, IHumanJointAxes>>> = {
  hips: {
    flexion: { x: 0, y: 0, z: -1 },
    abduction: { x: 1, y: 0, z: 0 },
    twist: { x: 0, y: 1, z: 0 },
  },
  ...HUMAN_SKIN_FACE_AXES,
};

/** The segment whose frame turns each bone, without its side. The toes lie as the foot. */
const SEGMENTS: ReadonlyMap<string, string> = new Map([
  ["hips", "pelvis"],
  ["spine", "spine"],
  ["chest", "chest"],
  ["neck", "thorax"],
  ["head", "head"],
  ["Shoulder", "clavicle"],
  ["UpperArm", "humerus"],
  ["LowerArm", "forearm"],
  ["Hand", "hand"],
  ["UpperLeg", "femur"],
  ["LowerLeg", "tibia"],
  ["Foot", "foot"],
  ["Toes", "foot"],
  ["ThumbMetacarpal", "thumb.metacarpal"],
  ["ThumbProximal", "thumb.proximal"],
  ["ThumbDistal", "thumb.distal"],
  ...([["Index", "index"], ["Middle", "middle"], ["Ring", "ring"], ["Little", "pinky"]] as const).flatMap(
    ([digit, role]): [string, string][] => [
      [`${digit}Proximal`, `${role}.proximal`],
      [`${digit}Intermediate`, `${role}.middle`],
      [`${digit}Distal`, `${role}.distal`],
    ],
  ),
]);
