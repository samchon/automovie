import {
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  AutoMovieHumanoidBone as Bone,
  IAutoMovieMotionHumanPerformance as Human,
  IAutoMoviePhysicalShape,
  IAutoMovieResolvedBone,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import { readPhysicalShape } from "../performance/readPhysicalShape";
import type { IRig } from "../performance/retainedRigs";
import type { IGroupMember } from "./IGroupMember";
import type { IGroupTrack } from "./IGroupTrack";

export function prepareGroupMember(
  track: IGroupTrack,
  index: number,
  rig: IRig,
  start: number,
  marker: Human.IGroupMarkers | undefined,
): IGroupMember | null {
  const motion: IGroupTrack["groupMotion"] = track.groupMotion;
  if (!motion || !(motion.speed >= 0 && motion.spin >= 0)) return null;
  // A performer shared with a marker group cannot use its marker as a body.
  if (!marker && rig.human && !rig.profile && !rig.segments && !rig.geometry)
    return null;
  const entry: IGroupMember["entry"] = track.sample({ filmSecond: start });
  const { bones, root } = entry.subject;
  if (!bones || !entry.shapes.length) return null;
  if (marker && (entry.shapes.length !== 1 || entry.shapes[0]!.partId !== marker.bone ||
      entry.shapes[0]!.geometry.kind !== "sphere" || entry.shapes[0]!.geometry.radius !== marker.radius))
    return null;
  const world: ReturnType<typeof Rigid.prepareCompose> = Rigid.prepareCompose(
    root,
  );
  const solids: IGroupMember["solids"][number][] = [];
  const carriers: Map<string, Bone> = new Map();
  for (const bone of rig.parents.keys()) carriers.set(bone, bone);
  for (const [i, shape] of entry.shapes.entries()) {
    const bone: Bone | undefined = shape.partId === null
      ? undefined
      : carriers.get(shape.partId);
    const joint: IAutoMovieResolvedBone | undefined = bone === undefined
      ? undefined
      : bones[Index[bone]];
    const physical: IAutoMoviePhysicalShape | null = readPhysicalShape(shape);
    if (!bone || !joint || !physical || shape.entryId !== track.id) return null;
    const origin: Vector = world({
      position: joint.worldPosition,
      rotation: joint.worldRotation,
    }).position;
    const { min, max } = shape.bounds;
    const radius: number = Math.hypot(
      Math.max(Math.abs(min.x - origin.x), Math.abs(max.x - origin.x)),
      Math.max(Math.abs(min.y - origin.y), Math.abs(max.y - origin.y)),
      Math.max(Math.abs(min.z - origin.z), Math.abs(max.z - origin.z)),
    );
    const bound: ReturnType<IGroupMember["rates"]> = rates(bone, radius);
    if (!bound) return null;
    solids.push({ index: i, bone, shape, physical, speed: bound.speed });
  }

  // Per-preparation observations are shared across constraints. Playback uses
  // the caller's rows and retains neither this table nor the sampled poses.
  const samples: Map<number, IGroupMember["entry"]> = new Map();
  return {
    id: track.id, index, rig, entry, start, solids, times: motion.times, rates,
    offset: { x: 0, y: 0, z: 0 },
    sample(time) {
      let row: IGroupMember["entry"] | undefined = samples.get(time);
      if (!row) {
        row = time === start && this.offset.x === 0 && this.offset.z === 0
          ? entry : track.sample({ filmSecond: time }, this.offset);
        samples.set(time, row);
      }
      return row;
    },
  };

  // hpp-core bc815168 src/continuous-validation/solid-solid-collision.cc:215-247,
  // tests/test-continuous-validation.cc:134-153. Each ancestor turns the
  // remaining chain plus the local reach, in metres per radian.
  function rates(
    bone: Bone,
    radius: number,
  ): ReturnType<IGroupMember["rates"]> {
    if (!motion || !bones) return null;
    let speed: number = motion.speed;
    let spin: number = motion.spin;
    let current: Bone | null = bone;
    let remaining: number = rig.parents.size;
    while (current !== null) {
      const joint: IAutoMovieResolvedBone | undefined = bones[Index[current]];
      const parent: Bone | null | undefined = rig.parents.get(current);
      if (!joint || parent === undefined || --remaining < 0) return null;
      const rate: number = motion.joints.get(current) ?? 0;
      if (!(rate >= 0)) return null;
      speed += rate * radius;
      spin += rate;
      if (parent === null) {
        speed += motion.spin * (radius + V.length(joint.worldPosition));
      } else {
        const next: IAutoMovieResolvedBone | undefined = bones[Index[parent]];
        if (!next) return null;
        radius += V.distance(joint.worldPosition, next.worldPosition);
      }
      current = parent;
    }
    return Number.isFinite(speed) && Number.isFinite(spin)
      ? { speed, spin }
      : null;
  }
}
