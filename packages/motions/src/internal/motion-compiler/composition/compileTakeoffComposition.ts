import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanFlight,
  IAutoMovieMotionHumanPreparedContact,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanPreparedTrack,
  IAutoMovieResult,
} from "@automovie/interface";

import { refuseHumanMotion } from "../../human-refusal-diagnostics/refuseHumanMotion";
import { prepareHumanAuthoringResult } from "../../part-composition/prepareHumanAuthoringResult";

/**
 * Bind the admitted push on its measured initial clock. A later flight
 * supplies the final clock and outcomes. Only the post-release hold may
 * change length. Contact shares retain their original absolute seconds.
 *
 * @param context The action that measured the push.
 * @param accepted Successful push, including its original findings.
 * @param original Duration used to encode the push's contact shares.
 * @param release End of the immutable part of the push, in local seconds.
 * @returns A continuation with independent output and cutoff per call.
 */
export function compileTakeoffComposition(
  context: IAutoMovieMotionHumanActionContext,
  accepted: IAutoMovieResult.ISuccess<IAutoMovieMotionHumanPreparedPart, IAutoMovieMotionError>,
  original: number,
  release: number,
): IAutoMovieMotionHumanFlight.IPreparedTakeoff["compose"] {
  const part: IAutoMovieMotionHumanPreparedPart = accepted.value;
  return function compose(
    plan: Parameters<IAutoMovieMotionHumanFlight.IPreparedTakeoff["compose"]>[0],
  ): ReturnType<IAutoMovieMotionHumanFlight.IPreparedTakeoff["compose"]> {
    const { phases, parts }: typeof plan = plan;
    let end: number = release;
    let complete: boolean = true;
    for (const outcome of parts) {
      const next: IAutoMovieMotionHumanPreparedPart | null =
        "success" in outcome ? outcome.value : outcome;
      if (next !== null)
        for (const track of next.tracks) end = Math.max(end, track.end);
      if ("success" in outcome && !outcome.success) {
        complete = false;
        break;
      }
    }
    if (complete) {
      if (phases.end < end)
        return refuseHumanMotion({
          kind: "parameter", axis: "end", value: phases.end,
          reason: "the action ends before the prepared push and flight",
          fix: "end the action at or after the last flight track",
        }, context.offset + phases.end);
      end = phases.end;
    }
    function contacts(
      source: IAutoMovieMotionHumanPreparedPart,
      duration: number,
    ): readonly IAutoMovieMotionHumanPreparedContact[] {
      const input: readonly IAutoMovieMotionHumanPreparedContact[] = source.contacts;
      if (duration === end || input.length === 0) return input;
      return input.flatMap(
        (
          contact: IAutoMovieMotionHumanPreparedContact,
        ): IAutoMovieMotionHumanPreparedContact[] => {
          const start: number = contact.start * duration;
          if (start >= end) return [];
          return [
            {
              ...contact,
              start: start / end,
              end: Math.min(1, contact.end * duration / end),
            },
          ];
        },
      );
    }
    const base: IAutoMovieMotionHumanPreparedPart = end === original ? part : {
      ...part,
      tracks: part.tracks.flatMap(
        (
          track: IAutoMovieMotionHumanPreparedTrack,
        ): IAutoMovieMotionHumanPreparedTrack[] =>
          track.start < release ? [track] : end === release ? [] : [{ ...track, end }],
      ),
      contacts: contacts(part, original),
    };
    const result: ReturnType<typeof prepareHumanAuthoringResult> = prepareHumanAuthoringResult(context, {
      ...plan,
      phases: end === phases.end ? phases : { ...phases, end },
      base: { ...accepted, value: base },
      parts: end === phases.end ? parts : parts.map(
        (
          outcome: IAutoMovieMotionHumanAuthoring.IPartOutcome,
        ): IAutoMovieMotionHumanAuthoring.IPartOutcome => {
          if (!("success" in outcome))
            return { ...outcome, contacts: contacts(outcome, phases.end) };
          // An interrupted part already reports shares of its own prefix.
          if (!outcome.success) return outcome;
          return { ...outcome, value: { ...outcome.value, contacts: contacts(outcome.value, phases.end) } };
        },
      ),
    });
    // A slide can reach the ground without reaching a resting base. Only
    // contacts retained by composition can supersede the takeoff's end.
    if (!result.success && result.value?.ends?.kind === "airborne" &&
      result.value.contacts.some((
        contact: IAutoMovieMotionHumanPreparedContact,
      ): boolean =>
        contact.kind === "bear" && contact.end === 1 && contact.start * end >= release,
      )) {
      const { ends: _airborne, ...grounded }: NonNullable<typeof result.value> = result.value;
      return { ...result, value: grounded };
    }
    return result;
  };
}
