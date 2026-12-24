import {
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieRigidTransform as Frame,
  IAutoMovieCompilerMotion as Motion,
  IAutoMoviePerformanceReader as Reader,
} from "@automovie/interface";

import { type IRig } from "../performance/retainedRigs";

/** A root starts each occurrence, including repeated requests for the same performer. */
export function articulatedTracks(
  samples: readonly Reader.ISubject[],
  times: readonly number[],
  rig?: IRig,
): Motion.ITrack[] | null {
  const sampleCount = samples.length;
  const performer = samples[0]!.id;
  for (let i = 1; i < sampleCount; ++i) {
    if (samples[i]!.id !== performer) return null;
  }
  const filmSeconds = [...times];
  const rootFrames: Frame[] = new Array(sampleCount);
  for (let i = 0; i < sampleCount; ++i) {
    const r = samples[i]!.root;
    rootFrames[i] = copyFrame(r.position, r.rotation);
  }
  const tracks: Motion.ITrack[] = [
    { performer, joint: "root", filmSeconds, frames: rootFrames },
  ];
  if (!rig || !samples[0]!.bones) return tracks;
  for (const [joint, parent] of rig.parents) {
    const jointIndex = Index[joint];
    const parentIndex = parent === null ? -1 : Index[parent];
    const frames: Frame[] = new Array(sampleCount);
    for (let i = 0; i < sampleCount; ++i) {
      const bones = samples[i]!.bones;
      const bone = bones?.[jointIndex];
      if (!bone) return null;
      if (parentIndex < 0) {
        frames[i] = copyFrame(bone.worldPosition, bone.worldRotation);
      } else {
        const carrier = bones?.[parentIndex];
        if (!carrier) return null;
        const inverse = Q.inverse(carrier.worldRotation);
        frames[i] = {
          position: Q.rotateVector(inverse, V.subtract(bone.worldPosition, carrier.worldPosition)),
          rotation: Q.normalize(Q.multiply(inverse, bone.worldRotation)),
        };
      }
    }
    tracks.push({ performer, joint, filmSeconds, frames });
  }
  return tracks;
}

function copyFrame(p: Frame["position"], r: Frame["rotation"]): Frame {
  return {
    position: { x: p.x, y: p.y, z: p.z },
    rotation: { x: r.x, y: r.y, z: r.z, w: r.w },
  };
}
