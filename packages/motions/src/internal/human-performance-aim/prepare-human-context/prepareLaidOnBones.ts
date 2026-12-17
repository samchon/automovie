import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanSegment,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

import type { IHumanFramePerson } from "../../frame-composition/IHumanFramePerson";
import type { IHumanFrameSegment } from "../../frame-composition/IHumanFrameSegment";
import { prepareReadHumanFrame } from "../../frame-composition/prepareReadHumanFrame";
import { preparePlacedHumanPerformanceBones } from "../../human-performance-reading/preparePlacedHumanPerformanceBones";

/**
 * The performer's display as an action's placement found it: the actions
 * placed before it, without it and those after it, the last of them running to
 * the end it had before the action cut it, and without the native breath,
 * which the resolved film adds only for display.
 *
 * While the action is placed the performer's display shows exactly those
 * actions, so there is no reader. Once the film holds the action, its display
 * shows the posture the action is still solving, and a reader shows the
 * actions before it instead.
 * Parameter person: The performer, as the action's placement begins.
 * Returns: The reader of requested bones at a film second, or none while the
 * film holds nothing past those actions.
 */
export function prepareLaidOnBones(
  person: IAutoMovieMotionHumanSegment.IPerson,
): () =>
  | ((
      requested: readonly AutoMovieHumanoidBone[],
    ) => (t: number) => IAutoMovieResolvedBones)
  | undefined {
  const placed: number = person.segments.length;
  const tail: IAutoMovieMotionHumanSegment | undefined = person.segments.at(-1);
  const end: number | undefined = tail?.end;
  let prepare:
    | ((
        requested: readonly AutoMovieHumanoidBone[],
      ) => (t: number) => IAutoMovieResolvedBones)
    | undefined;
  return () => {
    if (prepare !== undefined || person.segments.length <= placed)
      return prepare;
    const segments: IHumanFrameSegment[] = person.segments.slice(0, placed);
    if (tail !== undefined && end !== undefined && segments.at(-1) === tail)
      segments[placed - 1] = {
        get entryTime(): number {
          return tail.entryTime;
        },
        get composed(): IAutoMovieMotionHumanSegment["composed"] {
          return tail.composed;
        },
        end,
      };
    const before: IHumanFramePerson = {
      performer: person.performer,
      initial: person.initial,
      standing: person.standing,
      segments,
    };
    const frame: ReturnType<typeof prepareReadHumanFrame> =
      prepareReadHumanFrame(before);
    prepare = (requested) =>
      preparePlacedHumanPerformanceBones(person.performer.body, frame, requested);
    return prepare;
  };
}
