import {
  AutoMovieGeometryMath,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { HUMAN_JOINT_LIMITS } from "../humanoid-rom/HUMAN_JOINT_LIMITS";
import type { IWeighAuthoredSkinRowsInput } from "./IWeighAuthoredSkinRowsInput";
import { classifyOwner } from "./classifyOwner";

interface IHinge {
  readonly joint: IAutoMovieVector3;
  readonly normal: IAutoMovieVector3;
  readonly closing: IAutoMovieVector3 | undefined;
  readonly upper: number;
  readonly lower: number;
  readonly proximal: number;
  readonly distal: number;
  readonly scale: number;
  radius: number;
  far: number;
}

/**
 * Locate each flexion band in the plane bisecting its two rest shafts.
 *
 * A cubic transition over [-H, H] has maximum slope 3/(4H). For the
 * dual-quaternion blend of two rotations about a common axis the peak
 * angular slope with respect to weight is 4 tan(turn/4). Their product
 * times the inner radius reaches one at H = 3 r tan(turn/4). The actual
 * section includes any offset of the joint from the centre of the skin.
 */
export function prepareLimbHinges(
  input: IWeighAuthoredSkinRowsInput,
  place: ReadonlyMap<string, IAutoMovieVector3>,
  slots: ReadonlyMap<string, number>,
  owner: Int32Array,
  visit?: (a: number, b: number, c: number) => void,
): readonly (IHinge | undefined)[] {
  const { positions, indices } = input;
  const byBone: Map<string, IHinge> = new Map();
  const hinges = input.owners.map((owner): IHinge | undefined => {
    const region = classifyOwner(owner);
    if (region?.kind !== "arm" && region?.kind !== "leg") return undefined;
    const arm: boolean = region.kind === "arm";
    const limb: string = arm ? "Arm" : "Leg";
    const parent: string = region.side + "Upper" + limb;
    const bone: string = region.side + "Lower" + limb;
    const known: IHinge | undefined = byBone.get(bone);
    if (known) return known;
    const upper: number | undefined = slots.get(parent);
    const lower: number | undefined = slots.get(bone);
    const start: IAutoMovieVector3 | undefined = place.get(parent);
    const joint: IAutoMovieVector3 | undefined = place.get(bone);
    const end: IAutoMovieVector3 | undefined =
      place.get(region.side + (arm ? "Hand" : "Foot")) ?? input.ends.get(bone)?.[0];
    if (upper === undefined || lower === undefined || !start || !joint || !end)
      return undefined;
    const a: IAutoMovieVector3 = AutoMovieGeometryVector3.subtract(joint, start);
    const b: IAutoMovieVector3 = AutoMovieGeometryVector3.subtract(end, joint);
    if (AutoMovieGeometryVector3.length(a) === 0 || AutoMovieGeometryVector3.length(b) === 0) return undefined;
    const sum: IAutoMovieVector3 = AutoMovieGeometryVector3.add(AutoMovieGeometryVector3.normalize(a), AutoMovieGeometryVector3.normalize(b));
    if (AutoMovieGeometryVector3.length(sum) === 0) return undefined;
    const normal: IAutoMovieVector3 = AutoMovieGeometryVector3.normalize(sum);
    const range = input.bones?.find((item): boolean => item.bone === bone)?.constraint?.flexion ??
      HUMAN_JOINT_LIMITS[bone as keyof typeof HUMAN_JOINT_LIMITS]?.flexion;
    if (!range) return undefined;
    const { neutral = 0, sign = 1 } = input.restFrames?.[bone]?.flexion ?? {};
    const turn: number = Math.abs(range.max - neutral) >= Math.abs(range.min - neutral)
      ? range.max - neutral
      : range.min - neutral;
    const axis: IAutoMovieVector3 | undefined = input.jointAxes?.[bone]?.flexion;
    const rotation = input.rest.find((item): boolean => item.bone === bone)?.worldRotation;
    const across: IAutoMovieVector3 | undefined = axis && rotation
      ? AutoMovieGeometryVector3.cross(AutoMovieGeometryQuaternion.rotateVector(rotation, axis), normal)
      : undefined;
    const hinge: IHinge = {
      joint,
      normal,
      closing: across && AutoMovieGeometryVector3.length(across) > 0
        ? AutoMovieGeometryVector3.scale(AutoMovieGeometryVector3.normalize(across), Math.sign(turn) * sign)
        : undefined,
      upper,
      lower,
      proximal: AutoMovieGeometryVector3.dot(a, normal),
      distal: AutoMovieGeometryVector3.dot(b, normal),
      scale: 3 * AutoMovieGeometryMath.tan(Math.abs(turn) * Math.PI / 720),
      radius: 0,
      far: 0,
    };
    byBone.set(bone, hinge);
    return hinge;
  });
  if (indices.length === 0) return hinges;
  if (byBone.size === 0) {
    if (visit)
      for (let i: number = 0; i < indices.length; i += 3)
        visit(indices[i]!, indices[i + 1]!, indices[i + 2]!);
    return hinges;
  }

  // Each limb contributes only its own intersection with the plane.
  // Linear edge intersections also include a section between loft rows.
  const along: Float64Array = new Float64Array(positions.length / 3);
  for (let v: number = 0; v < along.length; ++v) {
    const o: number = 3 * v;
    const hinge: IHinge | undefined = hinges[owner[v]!];
    if (!hinge) continue;
    const { joint, normal } = hinge;
    along[v] = (positions[o]! - joint.x) * normal.x +
      (positions[o + 1]! - joint.y) * normal.y +
      (positions[o + 2]! - joint.z) * normal.z;
  }
  for (let i: number = 0; i < indices.length; i += 3) {
    const a: number = indices[i]!;
    const b: number = indices[i + 1]!;
    const c: number = indices[i + 2]!;
    visit?.(a, b, c);
    const sa: boolean = along[a]! < 0;
    const sb: boolean = along[b]! < 0;
    const sc: boolean = along[c]! < 0;
    if (sa === sb && sb === sc) continue;
    const hinge: IHinge | undefined = hinges[owner[a]!];
    if (!hinge || hinges[owner[b]!] !== hinge || hinges[owner[c]!] !== hinge) continue;
    if (sa !== sb) cross(hinge, a, b);
    if (sb !== sc) cross(hinge, b, c);
    if (sc !== sa) cross(hinge, c, a);
  }
  // Use at least the half thickness of the section. An eccentric knee
  // pivot can sit just inside the back of the leg, yet its outer arc
  // still has to follow the breadth of the joint.
  for (const hinge of byBone.values())
    hinge.radius = Math.max(hinge.radius, (hinge.radius - hinge.far) / 2);
  return hinges;

  function cross(hinge: IHinge, a: number, b: number): void {
    const t: number = along[a]! / (along[a]! - along[b]!);
    const { joint, closing } = hinge;
    const i: number = 3 * a;
    const j: number = 3 * b;
    const x: number = positions[i]! - joint.x + t * (positions[j]! - positions[i]!);
    const y: number = positions[i + 1]! - joint.y + t * (positions[j + 1]! - positions[i + 1]!);
    const z: number = positions[i + 2]! - joint.z + t * (positions[j + 2]! - positions[i + 2]!);
    const depth: number = closing
      ? x * closing.x + y * closing.y + z * closing.z
      : Math.sqrt(x * x + y * y + z * z);
    hinge.radius = Math.max(hinge.radius, depth);
    hinge.far = Math.min(hinge.far, depth);
  }
}
