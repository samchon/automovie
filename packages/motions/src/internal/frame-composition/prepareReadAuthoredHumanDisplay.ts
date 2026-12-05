import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanComposed,
  IAutoMovieMotionHumanSegment,
  IAutoMoviePose,
} from "@automovie/interface";

import { hasDirectHumanDisplay } from "../human-performance-reading/display/hasDirectHumanDisplay";
import { preparePosedHumanFrame } from "./preparePosedHumanFrame";
import { prepareProjectedHumanFrame } from "./prepareProjectedHumanFrame";
import { prepareReadHumanDisplay } from "./prepareReadHumanDisplay";

/**
 * Read a settled display through each directly shown action's projected sample,
 * keeping the two held seconds an action can retain.
 *
 * An action with launches, sources, placement or follows, or a person still
 * settling, is read through its full composed posture instead. `copy` gives
 * every caller of a held second its own value.
 */
export function prepareReadAuthoredHumanDisplay<Sample>(
  person: IAutoMovieMotionHumanSegment.IPerson,
  requested: readonly AutoMovieHumanoidBone[] | undefined,
  project: (pose: IAutoMoviePose) => Sample,
  copy: (sample: Sample) => Sample,
): (t: number) => Sample {
  const { body } = person.performer;
  const posed = preparePosedHumanFrame(body);
  const settled = person.entered;
  const bindings = new Map<
    IAutoMovieMotionHumanComposed,
    IDisplayBinding<Sample>
  >();
  if (settled !== undefined)
    for (const segment of person.segments) {
      if (
        !hasDirectHumanDisplay(person, segment, {
          start: segment.entryTime,
          end: segment.end,
        }) ||
        segment.motion.launches.length !== 0 ||
        segment.composed.motion.tracks.some(
          (track) => track.type !== "prop" && (
            track.source !== undefined ||
            (track.type === "posture" && (
              track.placed !== undefined ||
              track.preparePlaced !== undefined ||
              track.stop !== undefined ||
              (track.follows?.length ?? 0) !== 0
            ))
          ),
        )
      )
        continue;
      const { composed } = segment;
      const projected = requested === undefined
        ? undefined
        : prepareProjectedHumanFrame(body, composed.motion, requested);
      bindings.set(composed, {
        read: composed.read,
        representative: composed.representative,
        sample: (t) => project(projected === undefined
          ? posed(composed.read(t).posture)
          : projected(t)),
        held: [undefined, undefined],
      });
    }
  return prepareReadHumanDisplay(person, (time, segment, _channels, _near, _entering, held) => {
    if (segment === undefined) return project(person.standing);
    const { composed } = segment;
    const binding = person.ready === undefined && person.entered === settled
      ? bindings.get(composed)
      : undefined;
    if (
      binding?.read !== composed.read ||
      binding.representative !== composed.representative
    )
      return project(posed(composed.read(time).posture));
    if (!held) return binding.sample(time);
    const [first, second] = binding.held;
    if (first?.time === time) return copy(first.sample);
    if (second?.time === time) return copy(second.sample);
    const value: IHeldDisplay<Sample> = {
      time,
      sample: copy(binding.sample(time)),
    };
    binding.held[first === undefined ? 0 : 1] = value;
    return copy(value.sample);
  });
}

interface IDisplayBinding<Sample> {
  readonly read: IAutoMovieMotionHumanComposed["read"];
  readonly representative: IAutoMovieMotionHumanComposed["representative"];
  readonly sample: (t: number) => Sample;
  // An action can retain the still opening and its own held endpoint.
  readonly held: [IHeldDisplay<Sample> | undefined, IHeldDisplay<Sample> | undefined];
}

interface IHeldDisplay<Sample> {
  readonly time: number;
  readonly sample: Sample;
}
