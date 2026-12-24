import {
  AutoMovieGeometryDefaultJointAxes,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as R,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  AutoMovieClinicalAxis,
  AutoMovieHumanoidBone,
  IAutoMovieBone,
  IAutoMovieJointAxes,
  IAutoMovieQuaternion,
  IAutoMovieRestFrame,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieHumanoidRestFrame } from "../../rom/AutoMovieHumanoidRestFrame";
import type { IHumanDerivedSkinRig } from "./IHumanDerivedSkinRig";
import type { IRegisteredHumanSkinRig } from "./IRegisteredHumanSkinRig";
import { AutoMovieHumanoidJointAxes } from "../../rom/AutoMovieHumanoidJointAxes";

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
 * the middle neutral angle is zero, and a joint's axes must be square. Of those
 * two the one of the smaller range gives way, so its turns alone miss the
 * humanoid's by that angle's tilt.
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
  const places: Map<AutoMovieHumanoidBone, IAutoMovieBone> = new Map(
    humanoid.bones.map((bone): [AutoMovieHumanoidBone, IAutoMovieBone] => [
      bone.bone,
      bone,
    ]),
  );
  function frameOf(bone: AutoMovieHumanoidBone): IAutoMovieQuaternion {
    return R.inverse(bindings.get(bone)!.inverseBind).rotation;
  }
  const worlds: Map<AutoMovieHumanoidBone, IAutoMovieQuaternion> = new Map();
  const done: Set<AutoMovieHumanoidBone> = new Set();
  const bones: IAutoMovieBone[] = rig.skeleton.bones.map((
    entry,
  ): IAutoMovieBone => {
    const { bone, parent, rest, constraint }: IAutoMovieBone = entry;
    const world: IAutoMovieQuaternion = parent === null
      ? rest.rotation : Q.multiply(worlds.get(parent)!, rest.rotation);
    worlds.set(bone, world);
    const place: IAutoMovieBone | undefined = places.get(bone);
    if (place === undefined || place.parent === null || FACE.has(bone))
      return entry;

    const axes: IAutoMovieJointAxes =
      place.axes ?? AutoMovieHumanoidJointAxes[bone] ?? AutoMovieGeometryDefaultJointAxes;
    const frame: IAutoMovieRestFrame = AutoMovieHumanoidRestFrame[bone] ?? {};
    const [first, middle, last]: IOrder = orderOf(axes);
    const [u, v, w]: IAutoMovieVector3[] = [first, middle, last].map((name) =>
      V.scale(V.normalize(axes[name]), frame[name]?.sign ?? 1));
    const own: IAutoMovieQuaternion = frameOf(bone);
    const bound: IAutoMovieQuaternion = Q.multiply(
      Q.inverse(place.rest.rotation), Q.multiply(Q.inverse(frameOf(place.parent)), own),
    );

    // `bound` is a turn about u, then v, then w. It carries w off the first
    // two, and its inverse carries u off the last two.
    const hand: number = V.dot(V.cross(u!, v!), w!);
    const far: IAutoMovieVector3 = Q.rotateVector(bound, w!);
    const near: IAutoMovieVector3 = Q.rotateVector(Q.inverse(bound), u!);
    const angles: number[] = [
      Math.atan2(-hand * V.dot(far, v!), V.dot(far, w!)),
      Math.asin(Math.max(-1, Math.min(1, hand * V.dot(far, u!)))),
      Math.atan2(-hand * V.dot(near, v!), V.dot(near, u!)),
    ];

    // The axes in the skin bone's own frame.
    const local: IAutoMovieQuaternion = Q.multiply(Q.inverse(world), own);
    const turned: IAutoMovieQuaternion = Q.multiply(local, turnOf(w!, -angles[2]!));
    const a: IAutoMovieVector3 = Q.rotateVector(turned, Q.rotateVector(turnOf(v!, -angles[1]!), u!));
    const b: IAutoMovieVector3 = Q.rotateVector(turned, v!);
    const c: IAutoMovieVector3 = Q.rotateVector(local, w!);
    function rangeOf(name: AutoMovieClinicalAxis): number {
      const range = constraint?.[name];
      return range ? range.max - range.min : 0;
    }
    const square: IAutoMovieVector3[] = rangeOf(first) < rangeOf(last)
      ? [V.scale(V.normalize(V.cross(b, c)), hand), b, c]
      : [a, b, V.scale(V.normalize(V.cross(a, b)), hand)];

    const aligned: IAutoMovieJointAxes = { ...axes };
    const neutral: IAutoMovieRestFrame = {};
    const paired: AutoMovieHumanoidBone | null = pairOf(bone);
    const other: IAutoMovieJointAxes | undefined = paired === null ? undefined : jointAxes[paired];
    [first, middle, last].forEach((name, i): void => {
      let axis: IAutoMovieVector3 = square[i]!;
      let angle: number = (angles[i]! * 180) / Math.PI + (frame[name]?.neutral ?? 0);
      if (other !== undefined && done.has(paired!)) {
        const mirrored: IAutoMovieVector3 = { x: -other[name].x, y: -other[name].y, z: other[name].z };
        const level: number = restFrames[paired!]![name]!.neutral;
        if (
          V.distance(mirrored, axis) < MIRROR && Math.abs(level - angle) < MIRROR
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

const FACE: ReadonlySet<AutoMovieHumanoidBone> = new Set([
  "jaw",
  "leftEye",
  "rightEye",
]);

/** Rounding apart, in axis length and degrees, below which a pair is a reflection. */
const MIRROR: number = 1e-9;

/** The bone on the body's other side. */
function pairOf(bone: AutoMovieHumanoidBone): AutoMovieHumanoidBone | null {
  if (bone.startsWith("left"))
    return `right${bone.slice(4)}` as AutoMovieHumanoidBone;
  if (bone.startsWith("right"))
    return `left${bone.slice(5)}` as AutoMovieHumanoidBone;
  return null;
}

type IOrder = readonly [AutoMovieClinicalAxis, AutoMovieClinicalAxis, AutoMovieClinicalAxis];

/** The axes in the order their turns are multiplied. */
function orderOf(axes: IAutoMovieJointAxes): IOrder {
  if (axes.rotationOrder === "flexion-abduction-twist")
    return ["flexion", "abduction", "twist"];
  return axes.twistPlacement === "distal"
    ? ["abduction", "flexion", "twist"]
    : ["twist", "abduction", "flexion"];
}

function turnOf(axis: IAutoMovieVector3, angle: number): IAutoMovieQuaternion {
  const s: number = Math.sin(angle / 2);
  return {
    x: s * axis.x,
    y: s * axis.y,
    z: s * axis.z,
    w: Math.cos(angle / 2),
  };
}
