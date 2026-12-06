import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanComposed,
  IAutoMovieMotionHumanSegment,
  IAutoMoviePose,
} from "@automovie/interface";

import { hasDirectHumanDisplay } from "../human-performance-reading/display/hasDirectHumanDisplay";
import { prepareDirectHumanFrame } from "./prepareDirectHumanFrame";
import { preparePosedHumanFrame } from "./preparePosedHumanFrame";
import { prepareReadHumanDisplay } from "./prepareReadHumanDisplay";
import type { IDisplayBinding } from "./prepare-read-authored-human-display/IDisplayBinding";
import type { IHeldDisplay } from "./prepare-read-authored-human-display/IHeldDisplay";
import { readDirectHeldInstants } from "./prepare-read-authored-human-display/readDirectHeldInstants";

/**
 * Read a settled display through each directly shown action's projected sample,
 * preparing every certified held second once before sampling begins.
 *
 * Follows ozz-animation's separation of prepared track data from stateless
 * playback reads (`guillaumeblanc/ozz-animation@744eb9d`, MIT,
 * `src/animation/runtime/sampling_job.cc`, `SamplingJob::Run`): held poses are
 * evaluated once during preparation and read without mutating state during
 * playback. An action with launches, sources, placement or follows, or a person
 * still settling, is read through its full composed posture instead. `copy`
 * gives every caller of a held second its own value.
 */
export function prepareReadAuthoredHumanDisplay<Sample>(
  person: IAutoMovieMotionHumanSegment.IPerson,
  requested: readonly AutoMovieHumanoidBone[] | undefined,
  project: (pose: IAutoMoviePose) => Sample,
  copy: (sample: Sample) => Sample,
): (t: number) => Sample {
  const { body } = person.performer;
  const posed: ReturnType<typeof preparePosedHumanFrame> =
    preparePosedHumanFrame(body);
  const settled: IAutoMovieMotionHumanSegment.IPerson["entered"] =
    person.entered;
  const standing: Sample | undefined =
    settled !== undefined &&
    (person.segments.length === 0 || person.segments[0]!.entryTime > 0)
      ? copy(project(person.standing))
      : undefined;
  const bindings: Map<
    IAutoMovieMotionHumanComposed,
    IDisplayBinding<Sample>
  > = new Map<
    IAutoMovieMotionHumanComposed,
    IDisplayBinding<Sample>
  >();
  if (settled !== undefined) {
    const lastIndex: number = person.segments.length - 1;
    for (let index: number = 0; index <= lastIndex; ++index) {
      const segment: IAutoMovieMotionHumanSegment = person.segments[index]!;
      if (
        !hasDirectHumanDisplay(person, segment, {
          start: segment.entryTime,
          end: segment.end,
        }) ||
        segment.motion.launches.length !== 0 ||
        segment.composed.motion.tracks.some(
          (track) =>
            track.type !== "prop" &&
            (track.source !== undefined ||
              (track.type === "posture" &&
                (track.placed !== undefined ||
                  track.preparePlaced !== undefined ||
                  track.stop !== undefined ||
                  (track.follows?.length ?? 0) !== 0))),
        )
      )
        continue;
      const { composed } = segment;
      const projected: ReturnType<typeof prepareDirectHumanFrame> =
        requested === undefined
          ? undefined
          : prepareDirectHumanFrame(body, composed.motion, requested);
      const sample = (t: number): Sample =>
        project(
          projected === undefined
            ? posed(composed.read(t).posture)
            : projected(t),
        );
      const held: readonly IHeldDisplay<Sample>[] = readDirectHeldInstants(
        segment,
        index === lastIndex ||
          person.segments[index + 1]!.entryTime > segment.end,
      ).map(
        (time: number): IHeldDisplay<Sample> => ({
          time,
          sample: copy(sample(time)),
        }),
      );
      bindings.set(composed, {
        read: composed.read,
        representative: composed.representative,
        sample,
        held,
      });
    }
  }
  return prepareReadHumanDisplay(
    person,
    (time, segment, _channels, _near, _entering, held) => {
      if (segment === undefined)
        return standing !== undefined &&
          person.ready === undefined &&
          person.entered === settled
          ? copy(standing)
          : project(person.standing);
      const { composed } = segment;
      const binding: IDisplayBinding<Sample> | undefined =
        person.ready === undefined && person.entered === settled
          ? bindings.get(composed)
          : undefined;
      if (
        binding?.read !== composed.read ||
        binding.representative !== composed.representative
      )
        return project(posed(composed.read(time).posture));
      if (!held) return binding.sample(time);
      for (const prepared of binding.held)
        if (Object.is(prepared.time, time)) return copy(prepared.sample);
      return binding.sample(time);
    },
  );
}
