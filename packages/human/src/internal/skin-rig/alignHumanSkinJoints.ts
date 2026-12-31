import {
  AutoMovieGeometryMath,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryRigidTransform,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { clinicalOrder } from "../figure-rig/clinicalOrder";
import type { ClinicalAxis } from "../humanoid-rom/ClinicalAxis";
import { DEFAULT_JOINT_AXES } from "../humanoid-rom/DEFAULT_JOINT_AXES";
import { HUMANOID_JOINT_AXES } from "../humanoid-rom/HUMANOID_JOINT_AXES";
import { HUMANOID_REST_FRAMES } from "../humanoid-rom/HUMANOID_REST_FRAMES";
import type { IHumanJointAxes } from "../humanoid-rom/IHumanJointAxes";
import type { IHumanRestAngles } from "../humanoid-rom/IHumanRestAngles";
import { HUMAN_SKIN_FACE_AXES } from "./HUMAN_SKIN_FACE_AXES";
import type { IHumanBone } from "./IHumanBone";
import type { IHumanDerivedSkinRig } from "./IHumanDerivedSkinRig";
import type { IRegisteredHumanSkinRig } from "./IRegisteredHumanSkinRig";
import { swapSkinJointSide } from "./swapSkinJointSide";

/**
 * Read a registered skin's joints at the clinical angles of the performance.
 *
 * The skin is bound in the posture its figure was measured in, whose legs stand
 * apart and whose arms and fingers bend. The performance turns the humanoid,
 * where angle zero is straight. With `F` the humanoid bone's own frame in the
 * bound skin, the bound posture is the humanoid's pose of joint rotation
 * `inverse(L) inverse(F parent) F`, for `L` its rest turn. Its three clinical
 * angles are the neutral ones of the skin's joint. The rotation of a pose from
 * there is the product of three turns about fixed axes, which the later factors
 * of the bound posture carry, as in a product of exponentials (Brockett 1984,
 * "Robotic manipulators and the product of exponentials formula").
 *
 * The first and the last of those axes stand square to each other only where
 * the middle neutral angle is zero. They are stated as they stand, so every
 * pose turns the skin exactly as the humanoid.
 *
 * A pose that names every bone then stands the skin on the humanoid. A bone that
 * a pose leaves out keeps the bound posture. Where a pair of limbs reflects each
 * other up to rounding, the second takes the first's reflection exactly, which
 * lets the contact bake serve both. The jaw and the eyes rest at zero
 * and keep the axes measured on the face.
 */
export function alignHumanSkinJoints(
  rig: IHumanDerivedSkinRig,
  { humanoid, bindings }: Pick<IRegisteredHumanSkinRig, "humanoid" | "bindings">,
): IHumanDerivedSkinRig {
  const jointAxes: IHumanDerivedSkinRig["jointAxes"] = { ...rig.jointAxes };
  const restFrames: IHumanDerivedSkinRig["restFrames"] = { ...rig.restFrames };
  const places: Map<string, IHumanBone> = new Map(
    humanoid.bones.map((bone): [string, IHumanBone] => [bone.bone, bone]),
  );
  function frameOf(bone: string): IAutoMovieQuaternion {
    return AutoMovieGeometryRigidTransform.inverse(bindings.get(bone)!.inverseBind).rotation;
  }
  const worlds: Map<string, IAutoMovieQuaternion> = new Map();
  const done: Set<string> = new Set();
  const bones: IHumanBone[] = rig.skeleton.bones.map((
    entry,
  ): IHumanBone => {
    const { bone, parent, rest }: IHumanBone = entry;
    const world: IAutoMovieQuaternion = parent === null
      ? rest.rotation : AutoMovieGeometryQuaternion.multiply(worlds.get(parent)!, rest.rotation);
    worlds.set(bone, world);
    const place: IHumanBone | undefined = places.get(bone);
    if (place === undefined || place.parent === null || FACE.has(bone))
      return entry;

    const axes: IHumanJointAxes =
      place.axes ?? HUMANOID_JOINT_AXES[bone] ?? DEFAULT_JOINT_AXES;
    const frame: IHumanRestAngles = HUMANOID_REST_FRAMES[bone] ?? {};
    const [first, middle, last] = clinicalOrder(axes) as readonly [ClinicalAxis, ClinicalAxis, ClinicalAxis];
    const [u, v, w]: IAutoMovieVector3[] = [first, middle, last].map((name) =>
      AutoMovieGeometryVector3.scale(AutoMovieGeometryVector3.normalize(axes[name]), frame[name]?.sign ?? 1));
    const own: IAutoMovieQuaternion = frameOf(bone);
    const bound: IAutoMovieQuaternion = AutoMovieGeometryQuaternion.multiply(
      AutoMovieGeometryQuaternion.inverse(place.rest.rotation), AutoMovieGeometryQuaternion.multiply(AutoMovieGeometryQuaternion.inverse(frameOf(place.parent)), own),
    );

    // `bound` is a turn about u, then v, then w. It carries w off the first
    // two, and its inverse carries u off the last two.
    const hand: number = AutoMovieGeometryVector3.dot(AutoMovieGeometryVector3.cross(u!, v!), w!);
    const far: IAutoMovieVector3 = AutoMovieGeometryQuaternion.rotateVector(bound, w!);
    const near: IAutoMovieVector3 = AutoMovieGeometryQuaternion.rotateVector(AutoMovieGeometryQuaternion.inverse(bound), u!);
    const angles: number[] = [
      AutoMovieGeometryMath.atan2(-hand * AutoMovieGeometryVector3.dot(far, v!), AutoMovieGeometryVector3.dot(far, w!)),
      AutoMovieGeometryMath.asin(Math.max(-1, Math.min(1, hand * AutoMovieGeometryVector3.dot(far, u!)))),
      AutoMovieGeometryMath.atan2(-hand * AutoMovieGeometryVector3.dot(near, v!), AutoMovieGeometryVector3.dot(near, u!)),
    ];

    // The axes in the skin bone's own frame.
    const local: IAutoMovieQuaternion = AutoMovieGeometryQuaternion.multiply(AutoMovieGeometryQuaternion.inverse(world), own);
    const turned: IAutoMovieQuaternion = AutoMovieGeometryQuaternion.multiply(local, turnOf(w!, -angles[2]!));
    const own3: readonly IAutoMovieVector3[] = [
      AutoMovieGeometryQuaternion.rotateVector(turned, AutoMovieGeometryQuaternion.rotateVector(turnOf(v!, -angles[1]!), u!)),
      AutoMovieGeometryQuaternion.rotateVector(turned, v!),
      AutoMovieGeometryQuaternion.rotateVector(local, w!),
    ];

    const aligned: IHumanJointAxes = { ...axes };
    const neutral: IHumanRestAngles = {};
    const paired: string = swapSkinJointSide(bone);
    const other: IHumanJointAxes | undefined = jointAxes[paired];
    [first, middle, last].forEach((name, i): void => {
      let axis: IAutoMovieVector3 = own3[i]!;
      const raw: number = Math.abs(angles[i]!) < ZERO_ANGLE ? 0 : angles[i]!;
      let angle: number = (raw * 180) / Math.PI + (frame[name]?.neutral ?? 0);
      if (other !== undefined && done.has(paired)) {
        const mirrored: IAutoMovieVector3 = { x: -other[name].x, y: -other[name].y, z: other[name].z };
        const level: number = restFrames[paired]![name]!.neutral;
        if (
          AutoMovieGeometryVector3.distance(mirrored, axis) < MIRROR && Math.abs(level - angle) < MIRROR
        ) {
          axis = mirrored;
          angle = level;
        }
      }
      aligned[name] = axis;
      neutral[name] = { sign: 1, neutral: angle };
    });
    done.add(bone);
    jointAxes[bone] = aligned;
    restFrames[bone] = neutral;
    return { ...entry, axes: aligned };
  });
  return {
    ...rig,
    skeleton: { ...rig.skeleton, bones },
    jointAxes,
    restFrames,
  };
}

/** The joints that keep the axes measured on the face. */
const FACE: ReadonlySet<string> = new Set(Object.keys(HUMAN_SKIN_FACE_AXES));

/** Rounding apart, in axis length and degrees, below which a pair is a reflection. */
const MIRROR: number = 1e-9;

/** Quaternion roundtrip noise, in radians, below which a bound angle is zero. */
const ZERO_ANGLE: number = 1e-12;

function turnOf(axis: IAutoMovieVector3, angle: number): IAutoMovieQuaternion {
  const s: number = AutoMovieGeometryMath.sin(angle / 2);
  return {
    x: s * axis.x,
    y: s * axis.y,
    z: s * axis.z,
    w: AutoMovieGeometryMath.cos(angle / 2),
  };
}
