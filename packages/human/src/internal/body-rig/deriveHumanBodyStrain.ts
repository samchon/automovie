import type {
  AutoMovieHumanoidBone,
  AutoMovieSkinJoint,
  AutoMovieVector3Tuple,
  IAutoMovieMeshSkin,
} from "@automovie/interface";

import type { IHumanDerivedSkinRig } from "../skin-rig/IHumanDerivedSkinRig";
import type { IHumanBodyRig } from "./IHumanBodyRig";
import type { IHumanBodySegment } from "./IHumanBodySegment";

/**
 * Use the measured family diameter as the half-amplitude wavelength of
 * the screened surface fit. Its reciprocal angular frequency is the
 * screening length in metres.
 * Lump triangle area at the corners and weight it by their skin shares.
 * Each helper inherits the cross section of the family it deforms. Facial
 * controls have their own surface model and remain fixed here.
 *
 * The doubled length target and screening prior are documented in
 * docs/sources/posed-surface-strain.md.
 */
export function deriveHumanBodyStrain(
  rig: IHumanDerivedSkinRig,
  body: IHumanBodyRig,
  skin: IAutoMovieMeshSkin,
  positions: ArrayLike<number>,
  indices: ArrayLike<number>,
): IAutoMovieMeshSkin.IStrain {
  const families: Map<AutoMovieSkinJoint, number> = new Map();
  const origins: AutoMovieVector3Tuple[] = [];
  const axes: AutoMovieVector3Tuple[] = [];
  function ensureSegmentFamily(segment: IHumanBodySegment): number {
    const existing: number | undefined = families.get(segment.bone);
    if (existing !== undefined) return existing;
    const family: number = origins.length;
    families.set(segment.bone, family);
    origins[family] = segment.origin;
    axes[family] = segment.along;
    return family;
  }
  // Assign each helper and shoulder bone to its own anatomical segment cylinder
  // first so cross-girdle weight laws (e.g. UpperChest + Shoulder + UpperArm)
  // keep arm helpers on the arm's radius rather than the torso's.
  for (const side of ["left", "right"] as const) {
    const armFamily: number = ensureSegmentFamily(body.segments[side].upperArm);
    families.set(`${side}Shoulder` as AutoMovieSkinJoint, armFamily);
    for (const helper of body.helperLaws) {
      const segment: IHumanBodySegment =
        body.segments[side][
          helper.segment === "shoulder" ? "upperArm" : helper.segment
        ];
      families.set(
        `${side}${helper.name}` as AutoMovieSkinJoint,
        ensureSegmentFamily(segment),
      );
    }
  }
  for (const side of ["left", "right"] as const)
    for (const law of body.weightLaws) {
      const segment: IHumanBodySegment = body.segments[side][law.segment];
      const family: number = ensureSegmentFamily(segment);
      for (const source of [law.family, ...(law.companions ?? [])]) {
        const joint: AutoMovieSkinJoint = (
          source === "UpperChest"
            ? "upperChest"
            : source === "Chest"
              ? "chest"
              : source === "Hips"
                ? "hips"
                : `${side}${source}`
        ) as AutoMovieSkinJoint;
        if (!families.has(joint)) families.set(joint, family);
      }
      for (const { member } of law.members)
        if (member !== "bone") {
          const joint: AutoMovieSkinJoint = (
            member === "chest" ? "chest" : `${side}${member}`
          ) as AutoMovieSkinJoint;
          // Preserve a helper's primary limb family when a central law also shares weight onto it.
          if (!families.has(joint)) families.set(joint, family);
        }
    }
  // A measured longitudinal axis needs two joint centres. Use the next
  // pivot of a single-child chain and the incoming link at a terminal
  // phalanx or toe. Radial distance is invariant under reversal and
  // translation along that line. No virtual fingertip or radius is needed.
  const children: Map<AutoMovieHumanoidBone, AutoMovieHumanoidBone | null> = new Map();
  for (const { bone, parent } of rig.skeleton.bones)
    if (parent !== null)
      children.set(parent, children.has(parent) ? null : bone);
  for (const { bone: joint, parent } of rig.skeleton.bones) {
    if (
      families.has(joint) ||
      joint === "head" ||
      joint === "jaw" ||
      parent === "head"
    )
      continue;
    const other: AutoMovieHumanoidBone | null = children.get(joint) ?? parent;
    if (other === null) continue;
    const head: AutoMovieVector3Tuple = rig.jointPositions.get(joint)!;
    const tail: AutoMovieVector3Tuple = rig.jointPositions.get(other)!;
    const x: number = tail[0] - head[0];
    const y: number = tail[1] - head[1];
    const z: number = tail[2] - head[2];
    const length: number = Math.hypot(x, y, z);
    if (!length) continue;
    families.set(joint, origins.length);
    origins.push(head);
    axes.push([x / length, y / length, z / length]);
  }
  const familyOf: number[] = skin.joints.map(
    (joint: AutoMovieSkinJoint): number => families.get(joint) ?? -1,
  );
  const area: Float64Array = new Float64Array(positions.length / 3);
  for (let t: number = 0; t < indices.length; t += 3) {
    const a: number = indices[t]!;
    const b: number = indices[t + 1]!;
    const c: number = indices[t + 2]!;
    const x: number = positions[3 * b]! - positions[3 * a]!;
    const y: number = positions[3 * b + 1]! - positions[3 * a + 1]!;
    const z: number = positions[3 * b + 2]! - positions[3 * a + 2]!;
    const u: number = positions[3 * c]! - positions[3 * a]!;
    const v: number = positions[3 * c + 1]! - positions[3 * a + 1]!;
    const w: number = positions[3 * c + 2]! - positions[3 * a + 2]!;
    const share: number =
      Math.hypot(y * w - z * v, z * u - x * w, x * v - y * u) / 6;
    area[a] = area[a]! + share;
    area[b] = area[b]! + share;
    area[c] = area[c]! + share;
  }
  const mass: Float64Array = new Float64Array(origins.length);
  const moment: Float64Array = new Float64Array(origins.length);
  const stride: number =
    skin.influences ??
      (area.length > 0 ? skin.boneIndices.length / area.length : 4);
  const touched: Int32Array = new Int32Array(stride);
  const share: Float64Array = new Float64Array(origins.length);
  for (let point: number = 0; point < area.length; ++point) {
    if (!area[point]) continue;
    let count: number = 0;
    let total: number = 0;
    for (let k: number = stride * point; k < stride * point + stride; ++k) {
      const weight: number = skin.weights[k]!;
      if (!weight) continue;
      total += weight;
      const family: number = familyOf[skin.boneIndices[k]!]!;
      if (family < 0) continue;
      if (!share[family]) touched[count++] = family;
      share[family] = share[family]! + weight;
    }
    if (!count) continue;
    const portion: number = area[point]! / total;
    for (let i: number = 0; i < count; ++i) {
      const family: number = touched[i]!;
      accumulate(point, family, portion * share[family]!);
      share[family] = 0;
    }
  }
  function accumulate(point: number, family: number, amount: number): void {
    const origin: AutoMovieVector3Tuple = origins[family]!;
    const [u, v, w]: AutoMovieVector3Tuple = axes[family]!;
    const x: number = positions[3 * point]! - origin[0];
    const y: number = positions[3 * point + 1]! - origin[1];
    const z: number = positions[3 * point + 2]! - origin[2];
    const squared: number =
      (y * w - z * v) ** 2 + (z * u - x * w) ** 2 + (x * v - y * u) ** 2;
    mass[family] = mass[family]! + amount;
    moment[family] = moment[family]! + amount * squared;
  }
  const lengths: Float64Array = moment.map((sum: number, i: number): number =>
    mass[i]! > 0 ? Math.sqrt(sum / mass[i]!) / Math.PI : 0,
  );
  return {
    maximum: 2,
    radii: familyOf.map((family: number): number => lengths[family] ?? 0),
  };
}
