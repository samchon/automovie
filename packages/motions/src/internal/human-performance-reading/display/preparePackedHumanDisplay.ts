import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanSegment,
  IAutoMoviePose,
  IAutoMovieResolvedBone,
  IAutoMovieTransform,
} from "@automovie/interface";

import { findHumanPersonSlot } from "../../action-placement";
import type { IHumanPoseBones } from "../../body-kinematics/IHumanPoseBones";
import { preparePoseBones } from "../../body-kinematics/preparePoseBones";
import { prepareReadAuthoredHumanDisplay } from "../../frame-composition/prepareReadAuthoredHumanDisplay";
import type { IHumanPerformanceState } from "../../performance-state/IHumanPerformanceState";
import { refuseHumanMissing } from "../refuseHumanMissing";
import type { IPackedHumanDisplay } from "./IPackedHumanDisplay";
import type { IPackedHumanDisplayDemand } from "./IPackedHumanDisplayDemand";
import type { IPackedHumanDisplayTrack } from "./IPackedHumanDisplayTrack";
import { PACKED_HUMAN_DISPLAY_STRIDE } from "./PACKED_HUMAN_DISPLAY_STRIDE";
import type { Show } from "./Show";
import type { IPackedSample } from "./prepare-packed-human-display/IPackedSample";

/**
 * Prepare each demanded performer's display rows once into flat typed arrays
 * matching the `#4795 §5` / `#4776` layout so playback reads contiguous numbers
 * with zero per-frame pose or FK evaluation and zero retained JS bone graphs.
 *
 * Mirrors ozz-animation's separation of prepared track sampling from playback
 * (`guillaumeblanc/ozz-animation@744eb9d`, MIT,
 * `src/animation/runtime/sampling_job.cc` and
 * `src/animation/runtime/local_to_model_job.cc`) and OpenUSD's `UsdSkelAnimation`.
 * Only the bones named in each performer's `order` are projected, and held
 * segments are sampled once via `prepareReadAuthoredHumanDisplay`.
 */
export function preparePackedHumanDisplay(
  self: IHumanPerformanceState,
  end: number,
  demand: IPackedHumanDisplayDemand,
  show: (subject: string) => Show | undefined = () => undefined,
): IPackedHumanDisplay {
  const { rate, start, frames, duration } = demand;
  const offsets: readonly number[] =
    demand.offsets === undefined || demand.offsets.length === 0
      ? [0]
      : [...demand.offsets];
  const float32: boolean = demand.precision === "float32";
  const sampleCount: number = offsets.length;
  const totalInstants: number = frames * sampleCount;
  const instants: number[] = new Array<number>(totalInstants);
  for (let f: number = 0; f < frames; ++f) {
    const isFinalWithDuration: boolean =
      duration !== undefined && f === frames - 1;
    for (let s: number = 0; s < sampleCount; ++s) {
      const requested: number = isFinalWithDuration
        ? duration + offsets[s]! / rate
        : (f + offsets[s]!) / rate + start;
      instants[f * sampleCount + s] = Math.min(end, Math.max(0, requested));
    }
  }
  const tracks: IPackedHumanDisplayTrack[] = [];
  let bytes: number = 0;
  for (const row of demand.people) {
    const slot: number = findHumanPersonSlot(self, row.subject);
    if (slot < 0)
      throw refuseHumanMissing(
        "performer",
        row.subject,
        self.people.map(
          (person: IAutoMovieMotionHumanSegment.IPerson): string =>
            person.performer.subject,
        ),
      );
    const person: IAutoMovieMotionHumanSegment.IPerson = self.people[slot]!;
    const { body } = person.performer;
    const order: readonly AutoMovieHumanoidBone[] = [...row.order];
    const boneIndices: readonly number[] = order.map(
      (bone: AutoMovieHumanoidBone): number => AutoMovieEngineBoneIndex[bone],
    );
    const resolveBones: IHumanPoseBones = preparePoseBones(body, order);
    const apply: Show | undefined = show(row.subject);
    const readSample: (t: number) => IPackedSample =
      apply === undefined
        ? prepareReadAuthoredHumanDisplay<IPackedSample>(
            person,
            order,
            (pose: IAutoMoviePose): IPackedSample => ({
              root: pose.root,
              compression: pose.compression ?? 0,
              bones: resolveBones(pose),
            }),
            (sample: IPackedSample): IPackedSample => sample,
          )
        : ((): ((t: number) => IPackedSample) => {
            const readBaked: (t: number) => IAutoMoviePose =
              prepareReadAuthoredHumanDisplay<IAutoMoviePose>(
                person,
                undefined,
                (pose: IAutoMoviePose): IAutoMoviePose => pose,
                (pose: IAutoMoviePose): IAutoMoviePose => pose,
              );
            return (t: number): IPackedSample => {
              const pose: IAutoMoviePose = apply(t, readBaked(t));
              return {
                root: pose.root,
                compression: pose.compression ?? 0,
                bones: resolveBones(pose),
              };
            };
          })();
    const rowsPerSample: number = order.length + 1;
    const length: number =
      totalInstants * rowsPerSample * PACKED_HUMAN_DISPLAY_STRIDE;
    const values: Float64Array | Float32Array = float32
      ? new Float32Array(length)
      : new Float64Array(length);
    for (let sampleIdx: number = 0; sampleIdx < totalInstants; ++sampleIdx) {
      const sample: IPackedSample = readSample(instants[sampleIdx]!);
      const sampleBase: number =
        sampleIdx * rowsPerSample * PACKED_HUMAN_DISPLAY_STRIDE;
      for (let b: number = 0; b < order.length; ++b) {
        const bone: IAutoMovieResolvedBone | undefined =
          sample.bones[boneIndices[b]!];
        if (bone === undefined) continue;
        const base: number = sampleBase + b * PACKED_HUMAN_DISPLAY_STRIDE;
        values[base] = bone.worldPosition.x;
        values[base + 1] = bone.worldPosition.y;
        values[base + 2] = bone.worldPosition.z;
        values[base + 3] = 0;
        values[base + 4] = bone.worldRotation.x;
        values[base + 5] = bone.worldRotation.y;
        values[base + 6] = bone.worldRotation.z;
        values[base + 7] = bone.worldRotation.w;
      }
      const rootBase: number =
        sampleBase + order.length * PACKED_HUMAN_DISPLAY_STRIDE;
      const root: IAutoMovieTransform | null = sample.root;
      if (root !== null) {
        values[rootBase] = root.translation.x;
        values[rootBase + 1] = root.translation.y;
        values[rootBase + 2] = root.translation.z;
        values[rootBase + 3] = sample.compression;
        values[rootBase + 4] = root.rotation.x;
        values[rootBase + 5] = root.rotation.y;
        values[rootBase + 6] = root.rotation.z;
        values[rootBase + 7] = root.rotation.w;
      } else {
        values[rootBase + 3] = sample.compression;
        values[rootBase + 7] = 1;
      }
    }
    bytes += values.byteLength;
    tracks.push({
      subject: row.subject,
      rate,
      start,
      frames,
      ...(duration === undefined ? {} : { duration }),
      offsets,
      order,
      values,
    });
  }
  return { tracks, bytes };
}
