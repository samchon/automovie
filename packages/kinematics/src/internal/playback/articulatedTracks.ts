import {
  AutoMovieGeometryBoneIndex as Index, AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid, AutoMovieGeometryTransform as Transform,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieCompilerMotion as Motion,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieResolvedBone,
  IAutoMovieRigidTransform as Frame,
} from "@automovie/interface";

import { type IRig, projectPolygon, rigSite } from "../performance/retainedRigs";

// three.js 7817146 examples/jsm/loaders/GLTFLoader.js:2181-2261.
// Keep exact key values, linear translation and shortest-arc rotations.
function readTrack(track: Motion.ITrack, time: number): Frame {
  const { filmSeconds: times, frames } = track;
  let i: number = 0;
  let j: number = times.length - 1;
  while (i < j) {
    const mid: number = Math.ceil((i + j) / 2);
    if (times[mid]! <= time) i = mid;
    else j = mid - 1;
  }
  const a: Frame = frames[i]!;
  if (time === times[i] || i === frames.length - 1) return structuredClone(a);
  const b: Frame = frames[i + 1]!;
  const t: number = (time - times[i]!) / (times[i + 1]! - times[i]!);
  return { position: V.prepareLerp(a.position, b.position)(t), rotation: Q.prepareSlerp(a.rotation, b.rotation)(t) };
}

function transform(bone: IAutoMovieResolvedBone): Frame {
  return { position: bone.worldPosition, rotation: bone.worldRotation };
}

/** A root starts each occurrence, including repeated requests for the same performer. */
export function articulatedTracks(
  samples: readonly Reader.ISubject[],
  times: readonly number[],
  rig?: IRig,
): Motion.ITrack[] | null {
  const performer = samples[0]!.id;
  if (samples.some((sample) => sample.id !== performer)) return null;
  const filmSeconds = [...times];
  const tracks: Motion.ITrack[] = [{ performer, joint: "root", filmSeconds,
    frames: samples.map((sample) => structuredClone(sample.root)) }];
  if (!rig || !samples[0]!.bones) return tracks;
  for (const [joint, parent] of rig.parents) {
    const frames: Frame[] = [];
    for (const { bones } of samples) {
      const bone = bones?.[Index[joint]];
      if (!bone) return null;
      if (parent === null) frames.push(structuredClone(transform(bone)));
      else {
        const carrier = bones?.[Index[parent]];
        if (!carrier) return null;
        frames.push(Rigid.prepareRelative(transform(carrier))(transform(bone)));
      }
    }
    tracks.push({ performer, joint, filmSeconds, frames });
  }
  return tracks;
}

/** Preserve child offsets through a turning parent, including between recorded keys. */
export function bindTracks(
  tracks: readonly Motion.ITrack[], rig?: IRig,
): (source: Reader.ISubject, second: number) => Reader.ISubject {
  const rootTrack = tracks[0]!;
  const joints = rig && tracks.length > 1 ? [...rig.parents] : [];
  return (source, second) => {
    const root = readTrack(rootTrack, second);
    const bones: (IAutoMovieResolvedBone | undefined)[] = [];
    for (const [index, [bone, parent]] of joints.entries()) {
      const local = readTrack(tracks[index + 1]!, second);
      const frame = parent === null ? local : Rigid.prepareCompose(transform(bones[Index[parent]]!))(local);
      bones[Index[bone]] = { bone, localRotation: local.rotation,
        worldPosition: frame.position, worldRotation: frame.rotation };
    }
    const fromWorld = Rigid.prepareRelative(source.root);
    const toWorld = Rigid.prepareCompose(root);
    return { ...source, root,
      bones: joints.length ? bones : source.bones,
      polygon: rig && joints.length ? projectPolygon(rig, root, bones) : source.polygon,
      frames: source.frames.map((frame) => {
        const { world } = frame;
        const local = rig && joints.length && (frame.type === "joint" || frame.type === "site")
          ? rigSite(rig, bones, frame.path[0]) : undefined;
        const value = toWorld(local ?? fromWorld({ position: world.translation, rotation: world.rotation }));
        return { ...frame, world: Transform.of(value.position, value.rotation, world.scale) };
      }),
    };
  };
}
