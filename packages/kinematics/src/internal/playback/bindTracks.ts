import {
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryTransform as Transform,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieRigidTransform as Frame,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieCompilerMotion as Motion,
  IAutoMoviePerformanceReader as Reader,
} from "@automovie/interface";

import {
  projectPolygon,
  rigSite,
  type IRig,
} from "../performance/retainedRigs";

/** Preserve child offsets through a turning parent, including between recorded keys. */
export function bindTracks(
  tracks: readonly Motion.ITrack[], rig?: IRig,
): (
  source: Reader.ISubject,
  key: number,
  blend: number | null,
) => Reader.ISubject {
  const rootTrack = tracks[0]!;
  const joints = rig && tracks.length > 1
    ? Array.from(rig.parents, ([bone, parent], index) => ({
        bone,
        boneIndex: Index[bone],
        parentIndex: parent === null ? -1 : Index[parent],
        track: tracks[index + 1]!,
      }))
    : [];
  const jointCount = joints.length;
  let boneLength = 0;
  for (let i = 0; i < jointCount; ++i) {
    const idx = joints[i]!.boneIndex + 1;
    if (idx > boneLength) boneLength = idx;
  }
  return (source, key, blend) => {
    const root = readTrack(rootTrack, key, blend);
    const bones: (IAutoMovieResolvedBone | undefined)[] = boneLength
      ? new Array(boneLength)
      : [];
    for (let i = 0; i < jointCount; ++i) {
      const { bone, boneIndex, parentIndex, track } = joints[i]!;
      const local = readTrack(track, key, blend);
      if (parentIndex < 0) {
        bones[boneIndex] = { bone, localRotation: local.rotation,
          worldPosition: local.position, worldRotation: local.rotation };
      } else {
        const parentBone = bones[parentIndex]!;
        bones[boneIndex] = {
          bone,
          localRotation: local.rotation,
          worldPosition: V.add(parentBone.worldPosition, Q.rotateVector(parentBone.worldRotation, local.position)),
          worldRotation: Q.normalize(Q.multiply(parentBone.worldRotation, local.rotation)),
        };
      }
    }
    const sourceFrames = source.frames;
    let frames: Reader.IFrame[];
    if (sourceFrames.length) {
      const srcPos = source.root.position;
      let invSrcRot: IAutoMovieQuaternion | undefined;
      const rootPos = root.position;
      const rootRot = root.rotation;
      frames = new Array(sourceFrames.length);
      for (let i = 0; i < sourceFrames.length; ++i) {
        const frame = sourceFrames[i]!;
        const { world } = frame;
        let local = rig && jointCount && (frame.type === "joint" || frame.type === "site")
          ? rigSite(rig, bones, frame.path[0])
          : undefined;
        if (!local) {
          invSrcRot ??= Q.inverse(source.root.rotation);
          local = {
            position: Q.rotateVector(invSrcRot, V.subtract(world.translation, srcPos)),
            rotation: Q.normalize(Q.multiply(invSrcRot, world.rotation)),
          };
        }
        frames[i] = {
          ...frame,
          world: Transform.of(
            V.add(rootPos, Q.rotateVector(rootRot, local.position)),
            Q.normalize(Q.multiply(rootRot, local.rotation)),
            world.scale,
          ),
        };
      }
    } else {
      frames = [];
    }
    return {
      ...source,
      root,
      bones: jointCount ? bones : source.bones,
      polygon: rig && jointCount
        ? projectPolygon(rig, root, bones)
        : source.polygon,
      frames,
    };
  };
}

// three.js 7817146 examples/jsm/loaders/GLTFLoader.js:2181-2261.
// Keep exact key values, linear translation and shortest-arc rotations.
function readTrack(track: Motion.ITrack, i: number, t: number | null): Frame {
  const a: Frame = track.frames[i]!;
  if (t === null) {
    const p = a.position, r = a.rotation;
    return {
      position: { x: p.x, y: p.y, z: p.z },
      rotation: { x: r.x, y: r.y, z: r.z, w: r.w },
    };
  }
  const b: Frame = track.frames[i + 1]!;
  const ap = a.position;
  const bp = b.position;
  return {
    position: {
      x: ap.x + (bp.x - ap.x) * t,
      y: ap.y + (bp.y - ap.y) * t,
      z: ap.z + (bp.z - ap.z) * t,
    },
    rotation: Q.prepareSlerp(a.rotation, b.rotation)(t),
  };
}
