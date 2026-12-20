import {
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryTransform as Transform,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieCompilerMotion as Motion,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieResolvedBone,
  IAutoMovieRigidTransform as Frame,
} from "@automovie/interface";

import { type IRig, projectPolygon, rigSite } from "../performance/retainedRigs";
import { trackTransform } from "./trackTransform";

// three.js 7817146 examples/jsm/loaders/GLTFLoader.js:2181-2261.
// Keep exact key values, linear translation and shortest-arc rotations.
function readTrack(track: Motion.ITrack, i: number, t: number | null): Frame {
  const a: Frame = track.frames[i]!;
  if (t === null) return structuredClone(a);
  const b: Frame = track.frames[i + 1]!;
  return { position: V.prepareLerp(a.position, b.position)(t), rotation: Q.prepareSlerp(a.rotation, b.rotation)(t) };
}

/** Preserve child offsets through a turning parent, including between recorded keys. */
export function bindTracks(
  tracks: readonly Motion.ITrack[], rig?: IRig,
): (source: Reader.ISubject, key: number, blend: number | null) => Reader.ISubject {
  const rootTrack = tracks[0]!;
  const joints = rig && tracks.length > 1 ? [...rig.parents] : [];
  return (source, key, blend) => {
    const root = readTrack(rootTrack, key, blend);
    const bones: (IAutoMovieResolvedBone | undefined)[] = [];
    for (const [index, [bone, parent]] of joints.entries()) {
      const local = readTrack(tracks[index + 1]!, key, blend);
      const frame = parent === null ? local : Rigid.prepareCompose(trackTransform(bones[Index[parent]]!))(local);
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
