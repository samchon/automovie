import {
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryRigidTransform as Rigid,
} from "@automovie/geometry";
import type {
  IAutoMovieCompilerMotion as Motion,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieRigidTransform as Frame,
} from "@automovie/interface";

import { type IRig } from "../performance/retainedRigs";
import { trackTransform } from "./trackTransform";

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
      if (parent === null) frames.push(structuredClone(trackTransform(bone)));
      else {
        const carrier = bones?.[Index[parent]];
        if (!carrier) return null;
        frames.push(Rigid.prepareRelative(trackTransform(carrier))(trackTransform(bone)));
      }
    }
    tracks.push({ performer, joint, filmSeconds, frames });
  }
  return tracks;
}
