import {
  IAutoMovieSequenceEntry,
  IAutoMovieShot,
  type IAutoMovieCut,
  type IAutoMovieEditPlan,
  type IAutoMoviePlaybackEditorialMarker,
  type IAutoMoviePlaybackEntry,
  type IAutoMoviePlaybackEvent,
  type IAutoMoviePlaybackTimeline,
  type IAutoMoviePreparePlaybackTimeline,
  type IAutoMovieSequence,
  type IAutoMovieTrim,
  type IAutoMovieViolationCollector,
} from "@automovie/interface";

import { AutoMovieEngineKeyframeSearch } from "../math/AutoMovieEngineKeyframeSearch";
import { AutoMovieEngineMath } from "../math/AutoMovieEngineMath";
import { AutoMovieEngineText } from "../text/AutoMovieEngineText";
import { AutoMovieEngineViolationCollector } from "../validation/AutoMovieEngineViolationCollector";
import { AutoMovieEnginePlayback } from "./AutoMovieEnginePlayback";
import type { IAuthoredShot } from "../internal/film-shared/IAuthoredShot";
import type { IEditorialMarkerTimelineProps } from "../internal/editorial-timeline/IEditorialMarkerTimelineProps";
import type { RequiredEvent } from "../internal/editorial-timeline/RequiredEvent";
import { TIME_EPSILON } from "../internal/editorial-timeline/TIME_EPSILON";
import { checkCutPropContinuity } from "../internal/editorial-timeline/checkCutPropContinuity";
import { exactPlaybackHardCut } from "../internal/film-shared/exactPlaybackHardCut";
import { placed } from "../internal/editorial-timeline/placed";

/** Cut a sequence and lay out its shot, event and editorial-marker timelines. */
export namespace AutoMovieEngineEditorial {
  /**
   * The ASSEMBLE consumer: fold the editor's cut-list into an
   * {@link IAutoMovieSequence} over the shots the pipeline actually built, or
   * return every violation at once.
   *
   * The layout gates are editorial arithmetic. Built shot ids are unique; the
   * frame rate is positive; there is at least one entry; every entry names a
   * built shot whose duration is positive; a trim has a finite positive
   * duration and a finite start, and lies inside `[0, shot.duration]`; the
   * entry rate is positive with a representable positive output span; the first
   * entry has no transition; and a transition is finite and positive, no longer
   * than either neighbour's played span, and does not overlap the previous
   * entry's own incoming transition inside that entry. An event trim resolves
   * two exact, uniquely occurring built shot events to the same numeric source
   * span before these checks. Pacing and continuity rationale stay prose.
   *
   * `runtime` is in seconds: the sum of each entry's played output span
   * (retained source duration divided by the entry rate) minus each
   * transition's duration, since a transition overlaps the previous entry's
   * tail. An unrepresentable runtime is refused at entries. Each event
   * requirement addresses one playback entry and must match one built shot
   * interaction event after trim and seam ownership. Prop requirements compare
   * sampled object-motion channels on the two retained sides of hard cuts.
   * Requirement lists and records are checked before their fields are read. The
   * sequence copies the plan's id, name, frame rate and entries in order,
   * borrowing numeric trim and transition objects, lowering event trims with
   * exact source ends, and recording only nondefault playback rates.
   */
  export function cutSequence(
    assemble: IAutoMovieEditPlan,
    shots: IAutoMovieShot[],
  ): IAutoMovieCut {
    const out: IAutoMovieViolationCollector =
      new AutoMovieEngineViolationCollector();
    shots.forEach((shot: IAutoMovieShot, index: number): void => {
      const existing: number = shots.findIndex(
        (other: IAutoMovieShot): boolean => other.id === shot.id,
      );
      if (existing < index)
        out.push(
          "type",
          `$shots[${index}].id`,
          `shot id "${shot.id}" is duplicated; first declared at $shots[${existing}].id`,
          shot.id,
        );
    });

    if (assemble.fps <= 0)
      out.push(
        "range",
        "$input.fps",
        `frame rate must be > 0, but was ${assemble.fps}`,
        assemble.fps,
      );
    if (assemble.entries.length === 0)
      out.push(
        "type",
        "$input.entries",
        "a film must contain at least one shot",
        assemble.entries,
      );
    for (let index: number = 0; index < assemble.entries.length; index++)
      if (assemble.entries[index] === undefined)
        out.push(
          "type",
          `$input.entries[${index}]`,
          "every edit entry must name one built shot; an entry is absent",
          undefined,
        );

    /*
     * Index each symbolically trimmed shot only on its first use.
     */
    const eventTimesByShot: Map<string, Map<string, number | null>> = new Map();

    /*
     * Resolve one exact id, reporting absent, repeated and invalid bounds
     * individually.
     */
    function resolveEventBound(
      times: Map<string, number | null>,
      shot: IAutoMovieShot,
      id: string,
      path: string,
    ): number | undefined {
      const time: number | null | undefined = times.get(id);
      if (time === undefined || time === null) {
        out.push(
          "type",
          path,
          `trim event "${id}" must match exactly once in shot "${shot.id}"`,
          id,
        );
        return undefined;
      }
      if (time < 0 || time > shot.duration) {
        out.push(
          "range",
          path,
          `trim event "${id}" must have a time inside shot "${shot.id}" [0, ${shot.duration}]`,
          time,
        );
        return undefined;
      }
      return time;
    }

    /*
     * Lower ordered, admitted event times without reconstructing an end beyond
     * the source event.
     */
    function trimBetweenEvents(start: number, end: number): IAutoMovieTrim {
      let duration: number = end - start;
      // The rounded difference overshoots. Its binary64 predecessor is the
      // largest smaller duration and brings the reconstructed end in bounds.
      if (start + duration > end) duration = AutoMovieEngineMath.adjacentFloat64(duration, false);
      return { start, duration };
    }

    /*
     * Store lowered source spans for the ordinary playback entries.
     */
    const trims: (IAutoMovieTrim | null)[] = [];
    const exactSourceEnds: Map<number, number> = new Map();
    let runtime: number = 0;
    let previousPlayed: number | null = null;
    let previousIncomingTransition: number = 0;
    assemble.entries.forEach(
      (entry: IAutoMovieEditPlan["entries"][number], i: number): void => {
        const shotIndex: number = shots.findIndex(
          (shot: IAutoMovieShot): boolean => shot.id === entry.shot,
        );
        const found: IAuthoredShot | undefined =
          shotIndex === -1
            ? undefined
            : { shot: shots[shotIndex]!, index: shotIndex };
        if (found === undefined) {
          out.push(
            "type",
            `$input.entries[${i}].shot`,
            `entry must reference a built shot, but "${entry.shot}" was never performed`,
            entry.shot,
          );
          previousPlayed = null;
          previousIncomingTransition = 0;
          return;
        }
        const shot: IAutoMovieShot = found.shot;
        const validShotDuration: boolean = shot.duration > 0;
        if (!validShotDuration)
          out.push(
            "range",
            `$shots[${shotIndex}].duration`,
            `referenced shot "${shot.id}" duration must be > 0 seconds, but was ${shot.duration}`,
            shot.duration,
          );
        let played: number = shot.duration;
        let validPlayedSpan: boolean = validShotDuration;
        let incomingTransition: number = 0;
        let trim: IAutoMovieTrim | null = entry.trim;
        const bounds: IAutoMovieEditPlan["entries"][number]["trimByEvents"] =
          entry.trimByEvents;
        if (bounds !== undefined) {
          const path: string = `$input.entries[${i}].trimByEvents`;
          if (trim !== null) {
            validPlayedSpan = false;
            out.push(
              "type",
              path,
              "event trim requires numeric trim to be null",
              bounds,
            );
          } else if (validShotDuration) {
            let times: Map<string, number | null> | undefined =
              eventTimesByShot.get(shot.id);
            if (times === undefined) {
              times = new Map();
              for (const event of shot.events ?? [])
                times.set(event.id, times.has(event.id) ? null : event.time);
              eventTimesByShot.set(shot.id, times);
            }
            const start: number | undefined = resolveEventBound(
              times,
              shot,
              bounds.startEvent,
              `${path}.startEvent`,
            );
            const end: number | undefined = resolveEventBound(
              times,
              shot,
              bounds.endEvent,
              `${path}.endEvent`,
            );
            if (start === undefined || end === undefined)
              validPlayedSpan = false;
            else if (end <= start) {
              validPlayedSpan = false;
              out.push(
                "range",
                path,
                "the trim end event must follow the start event",
                bounds,
              );
            } else {
              trim = trimBetweenEvents(start, end);
              exactSourceEnds.set(i, end);
            }
          }
        }
        trims[i] = trim;
        if (trim !== null && (bounds === undefined || validPlayedSpan)) {
          const start: number = trim.start;
          const duration: number = trim.duration;
          if (duration <= 0) {
            validPlayedSpan = false;
            out.push(
              "range",
              `$input.entries[${i}].trim.duration`,
              `trim duration must be > 0 seconds, but was ${duration}`,
              duration,
            );
          } else if (
            validShotDuration &&
            (start < 0 || start + duration > shot.duration)
          ) {
            validPlayedSpan = false;
            out.push(
              "range",
              `$input.entries[${i}].trim`,
              `trim [${start}, ${start + duration}] must lie inside shot "${shot.id}" [0, ${shot.duration}]`,
              trim,
              Math.max(-start, start + duration - shot.duration),
            );
          } else played = duration;
        }
        const playbackRate: number =
          entry.playbackRate === undefined ? 1 : entry.playbackRate;
        if (playbackRate <= 0) {
          validPlayedSpan = false;
          out.push(
            "range",
            `$input.entries[${i}].playbackRate`,
            `playback rate must be positive, but was ${playbackRate}`,
            playbackRate,
          );
        } else if (validPlayedSpan && playbackRate !== 1) {
          const start: number = runtime - (entry.transition?.duration ?? 0);
          played /= playbackRate;
          const end: number = start + played;
          if (played <= 0 || AutoMovieEngineMath.overflowsBinary64(played)) {
            validPlayedSpan = false;
            out.push(
              "range",
              `$input.entries[${i}].playbackRate`,
              "the playback rate must produce a positive output duration that does not overflow binary64",
              playbackRate,
            );
          } else if (end <= start) {
            validPlayedSpan = false;
            out.push(
              "range",
              `$input.entries[${i}].playbackRate`,
              "the output span is too short to advance the output clock",
              playbackRate,
            );
          }
        }
        if (entry.transition !== null) {
          if (i === 0)
            out.push(
              "type",
              `$input.entries[0].transition`,
              "the first entry has nothing to transition from",
              entry.transition,
            );
          else if (entry.transition.duration <= 0)
            out.push(
              "range",
              `$input.entries[${i}].transition.duration`,
              `transition duration must be > 0 seconds, but was ${entry.transition.duration}`,
              entry.transition.duration,
            );
          else if (validPlayedSpan && entry.transition.duration > played)
            out.push(
              "range",
              `$input.entries[${i}].transition.duration`,
              `transition (${entry.transition.duration}s) must not outlast the entry's played span (${played}s)`,
              entry.transition.duration,
              entry.transition.duration - played,
            );
          else if (
            previousPlayed !== null &&
            entry.transition.duration > previousPlayed
          )
            out.push(
              "range",
              `$input.entries[${i}].transition.duration`,
              `transition (${entry.transition.duration}s) must not outlast the previous entry's played span (${previousPlayed}s)`,
              entry.transition.duration,
              entry.transition.duration - previousPlayed,
            );
          else if (
            previousPlayed !== null &&
            previousIncomingTransition + entry.transition.duration >
              previousPlayed
          )
            out.push(
              "range",
              `$input.entries[${i}].transition.duration`,
              `adjacent transitions (${previousIncomingTransition}s + ${entry.transition.duration}s) must not overlap inside the previous entry's played span (${previousPlayed}s)`,
              entry.transition.duration,
              previousIncomingTransition +
                entry.transition.duration -
                previousPlayed,
            );
          else {
            runtime -= entry.transition.duration;
            incomingTransition = entry.transition.duration;
          }
        }
        runtime += played;
        previousPlayed = validPlayedSpan ? played : null;
        previousIncomingTransition = validPlayedSpan ? incomingTransition : 0;
      },
    );

    if (out.items.length > 0) return { success: false, violations: out.items };

    const sequence: IAutoMovieSequence = {
      id: assemble.sequence.id,
      name: assemble.sequence.name,
      shots: assemble.entries.map(
        (
          entry: IAutoMovieEditPlan["entries"][number],
          index: number,
        ): IAutoMovieSequenceEntry => ({
          shot: entry.shot,
          trim: trims[index]!,
          ...(exactSourceEnds.has(index)
            ? { exactSourceEnd: exactSourceEnds.get(index)! }
            : {}),
          transition: entry.transition,
          ...(entry.playbackRate === undefined || entry.playbackRate === 1
            ? {}
            : { playbackRate: entry.playbackRate }),
        }),
      ),
      fps: assemble.fps,
    };

    const requiredEvents: readonly RequiredEvent[] | undefined =
      assemble.requiredEvents;
    if (requiredEvents !== undefined && requiredEvents.length > 0) {
      const counts: Map<number, Map<string, number>> = new Map();
      for (const event of sequenceEventTimeline(sequence, shots)) {
        const entryCounts: Map<string, number> =
          counts.get(event.entry) ?? new Map();
        entryCounts.set(event.id, (entryCounts.get(event.id) ?? 0) + 1);
        counts.set(event.entry, entryCounts);
      }
      for (let index: number = 0; index < requiredEvents.length; index++) {
        const requirement: RequiredEvent = requiredEvents[index]!;
        const path: string = `$input.requiredEvents[${index}]`;
        const validEntry: boolean =
          requirement.entry >= 0 && requirement.entry < sequence.shots.length;
        if (!validEntry)
          out.push(
            "range",
            `${path}.entry`,
            "required event must address a playback entry by zero-based index",
            requirement.entry,
          );
        if (!validEntry) continue;

        const count: number =
          counts.get(requirement.entry)?.get(requirement.event) ?? 0;
        if (count !== 1)
          out.push(
            "type",
            `${path}.event`,
            `entry ${requirement.entry} must retain exactly one event "${requirement.event}", but retains ${count}`,
            count,
          );
      }
    }
    const requiredProps: IAutoMovieEditPlan["requiredPropContinuity"] =
      assemble.requiredPropContinuity;
    if (requiredProps !== undefined && requiredProps.length > 0)
      checkCutPropContinuity(
        sequence,
        requiredProps,
        (id: string): IAutoMovieShot =>
          shots.find((shot: IAutoMovieShot): boolean => shot.id === id)!,
        out,
      );
    if (out.items.length > 0) return { success: false, violations: out.items };
    return { success: true, sequence, runtime };
  }

  /**
   * Place every shot interaction event onto the sequence output clock, once per
   * play.
   *
   * An entry emits the events inside its trimmed source range `[from, to)`,
   * each at `start + (time - offset) / rate`; events outside every trim are
   * omitted. The source end uses the exact symbolic trim boundary when present.
   * An event at that boundary uses the played output end. The range is
   * half-open so an event exactly on a contiguous trim seam is emitted once, by
   * the entry that starts there. It closes at `to` in two cases: when the trim
   * ends at the shot's own end, so a shot-final event is never lost, and when
   * no other entry of the same shot both starts at that shot-local instant and
   * starts at this entry's global end, so cutting away exactly on a hit keeps
   * the hit. A replay of the same source span elsewhere on the output clock,
   * such as a flashback, does not take the seam event from the cut, because
   * only a globally contiguous entry shows the same on-screen instant.
   *
   * Each entry that shows an instant emits that instant's events at its own
   * global time, so an event replayed by a flashback lands once per play. The
   * events are ordered by global time, then entry index, then event id by
   * UTF-16 code units. Each keeps its shot-local `time` and adds `shotTime`,
   * `entry`, `shot` and `globalTime`. Throws what {@link sequenceTimeline}
   * throws.
   *
   * @param sequence The cut, already accepted by `cutSequence`.
   * @param shots Every shot the cut references.
   * @returns Every emitted play of every event, in output order.
   *
   *   Symbolic trims and retimed plays use exact event membership. On an adjacent
   *   same-shot hard cut involving either, both plays use exact adjoining
   *   edges. When the edges meet, the incoming source start owns the seam.
   *   Numeric duration reconstruction can disagree with that start by binary64
   *   roundoff. Outside a shared seam the numeric source end is the binary64
   *   sum of the start and duration. Select an end event explicitly to keep an
   *   independently authored time. If the numeric sum rounds back to the start,
   *   an event at that instant is still an opening event. Other numeric edges
   *   retain the existing tolerance.
   */
  export function sequenceEventTimeline(
    sequence: IAutoMovieSequence,
    shots: IAutoMovieShot[],
  ): IAutoMoviePlaybackEvent[] {
    const { timeline, shotById }: IAutoMoviePreparePlaybackTimeline.IResult =
      AutoMovieEnginePlayback.preparePlaybackTimeline(sequence, shots);
    const entriesByShot: Map<string, IAutoMoviePlaybackEntry[]> = new Map();
    let orderedStarts: boolean = true;
    let previousStart: number = -Infinity;
    for (const entry of timeline.entries) {
      orderedStarts &&= entry.start >= previousStart;
      previousStart = entry.start;
      const list: IAutoMoviePlaybackEntry[] = entriesByShot.get(entry.shot) ?? [];
      list.push(entry);
      entriesByShot.set(entry.shot, list);
    }

    const events: IAutoMoviePlaybackEvent[] = [];
    for (const entry of timeline.entries) {
      const shot: IAutoMovieShot = shotById.get(entry.shot)!.shot;
      const from: number = entry.offset;
      const exact: boolean = precise(entry);
      const previous: IAutoMoviePlaybackEntry | undefined =
        timeline.entries[entry.entry - 1];
      const next: IAutoMoviePlaybackEntry | undefined =
        timeline.entries[entry.entry + 1];
      const exactCutIn: boolean =
        previous !== undefined && preciseHardCut(previous, entry);
      const preciseNext: IAutoMoviePlaybackEntry | undefined =
        next !== undefined && preciseHardCut(entry, next) ? next : undefined;
      const sourceEndpoint: number = sourceEnd(entry, shot.duration);
      const outgoingSeam: number | undefined =
        preciseNext === undefined
          ? undefined
          : exactPlaybackHardCut(sequence, entry, preciseNext, sourceEndpoint);
      const to: number = outgoingSeam ?? sourceEndpoint;
      const fromEpsilon: number = exact || exactCutIn ? 0 : TIME_EPSILON;
      const exactEnd: boolean = exact || preciseNext !== undefined;
      const toEpsilon: number = exactEnd ? 0 : TIME_EPSILON;
      const globalEnd: number = entry.start + entry.played;
      const atShotEnd: boolean =
        outgoingSeam === undefined && Math.abs(to - shot.duration) <= toEpsilon;
      // An event exactly on this entry's trim end belongs to the entry that
      // starts there only when that entry also starts at this entry's global
      // end, sharing the on-screen instant; otherwise this entry keeps it.
      let firstCandidate: number | undefined;
      function ownedElsewhere(time: number): boolean {
        const plays: readonly IAutoMoviePlaybackEntry[] =
          entriesByShot.get(entry.shot)!;
        function owns(other: IAutoMoviePlaybackEntry): boolean {
          if (other.entry === entry.entry) return false;
          return exactEnd || precise(other)
            ? other.offset === time && other.start === globalEnd
            : Math.abs(other.offset - time) <= toEpsilon &&
                Math.abs(other.start - globalEnd) <= TIME_EPSILON;
        }
        if (plays.length === 1) return false;
        if (!orderedStarts || !Number.isFinite(globalEnd))
          return plays.some(owns);

        // Compare the rounded differences directly, as the tolerance test does.
        // Adding the tolerance to the end would round on a different clock.
        firstCandidate ??= AutoMovieEngineKeyframeSearch.prepareFirstAtOrAfter(
          plays.length,
          (index: number): number => plays[index]!.start - globalEnd,
        )(-toEpsilon);
        for (let index: number = firstCandidate; index < plays.length; ++index) {
          const other: IAutoMoviePlaybackEntry = plays[index]!;
          if (other.start - globalEnd > toEpsilon) break;
          if (owns(other)) return true;
        }
        return false;
      }
      for (const event of shot.events ?? []) {
        if (event.time < from - fromEpsilon) continue;
        if (exactEnd && event.time === from) {
          events.push(placed(event, entry, entry.start));
          continue;
        }
        if (
          atShotEnd
            ? event.time > to + toEpsilon
            : Math.abs(event.time - to) <= toEpsilon
              ? outgoingSeam !== undefined || ownedElsewhere(event.time)
              : event.time >= to - toEpsilon
        )
          continue;
        const globalTime: number =
          exactEnd && event.time === to
            ? globalEnd
            : entry.start + (event.time - from) / (entry.playbackRate ?? 1);
        events.push(
          placed(
            event,
            entry,
            exactEnd ? Math.min(globalTime, globalEnd) : globalTime,
          ),
        );
      }
    }
    return events.sort(
      (a: IAutoMoviePlaybackEvent, b: IAutoMoviePlaybackEvent): number =>
        a.globalTime - b.globalTime ||
        a.entry - b.entry ||
        AutoMovieEngineText.compareCodeUnits(a.id, b.id),
    );

    /*
     * Rates and symbolic anchors introduced strict source membership.
     */
    function precise(entry: IAutoMoviePlaybackEntry): boolean {
      return (
        entry.playbackRate !== undefined ||
        sequence.shots[entry.entry]!.exactSourceEnd !== undefined
      );
    }

    /*
     * A symbolic end or the end represented by the ordinary numeric span.
     */
    function sourceEnd(entry: IAutoMoviePlaybackEntry, duration: number): number {
      const source: IAutoMovieSequenceEntry = sequence.shots[entry.entry]!;
      return (
        source.exactSourceEnd ??
        entry.offset + (source.trim?.duration ?? duration)
      );
    }

    /*
     * A precise play makes both adjoining edges of a same-shot hard cut exact.
     */
    function preciseHardCut(
      outgoing: IAutoMoviePlaybackEntry,
      incoming: IAutoMoviePlaybackEntry,
    ): boolean {
      return (
        outgoing.shot === incoming.shot &&
        sequence.shots[incoming.entry]!.transition === null &&
        (precise(outgoing) || precise(incoming))
      );
    }
  }

  /**
   * Lay the cut onto the output clock, the playback mirror of `cutSequence`'s
   * runtime arithmetic: each entry occupies its retained source duration
   * divided by its playback rate, and a transition pulls its entry forward to
   * overlap the previous entry's tail by the transition's duration.
   *
   * Precondition: the sequence passed `cutSequence`, so every trim fits its
   * shot and every transition fits both adjacent output spans. The structural
   * faults this layout cannot proceed past still throw, naming the offending
   * position: an empty sequence, a transition on the first entry, a sequence
   * entry whose shot is not supplied, two supplied shots sharing an id, and a
   * nondefault playback rate that cannot produce a representable output span.
   *
   * @param sequence The cut, already accepted by `cutSequence`.
   * @param shots Every shot the cut references; extra shots are allowed.
   * @returns One placement per sequence entry and the total runtime in seconds.
   */
  export function sequenceTimeline(
    sequence: IAutoMovieSequence,
    shots: IAutoMovieShot[],
  ): IAutoMoviePlaybackTimeline {
    return AutoMovieEnginePlayback.preparePlaybackTimeline(
      sequence,
      shots,
    ).timeline;
  }

  /** Project admitted shot markers through each play of a sequence. */
  export function sequenceEditorialMarkerTimeline(
    sequence: Pick<IAutoMovieSequence, "shots">,
    { timeline, shotById }: IEditorialMarkerTimelineProps,
  ): IAutoMoviePlaybackEditorialMarker[] {
    const markers: IAutoMoviePlaybackEditorialMarker[] = [];

    for (const entry of timeline.entries) {
      const shot: Pick<
        IAutoMovieShot,
        "duration" | "editorialMarkers"
      > = shotById.get(entry.shot)!.shot;
      const sourceStart: number = entry.offset;
      const source: IAutoMovieSequenceEntry = sequence.shots[entry.entry]!;
      const sourceDuration: number = source.trim?.duration ?? shot.duration;
      const trimEnd: number = sourceStart + sourceDuration;

      // A rounded-down zero-width source interval still has an authored
      // duration. Keep that boundary separate from the next cut's source start.
      const next: IAutoMoviePlaybackEntry | undefined =
        timeline.entries[entry.entry + 1];
      const sourceEnd: number =
        source.exactSourceEnd ??
        (source.trim !== null &&
        trimEnd > sourceStart &&
        next !== undefined &&
        next.shot === entry.shot &&
        sequence.shots[next.entry]!.transition === null &&
        next.offset > sourceStart &&
        Math.abs(next.offset - trimEnd) <= Number.EPSILON * trimEnd
          ? next.offset
          : trimEnd);
      const rate: number = entry.playbackRate ?? 1;
      const outputEnd: number = entry.start + entry.played;
      const collapsed: boolean = sourceEnd === sourceStart;
      for (const marker of shot.editorialMarkers ?? []) {
        const isPoint: boolean = marker.startSeconds === marker.endSeconds;
        const retainedStartSeconds: number = Math.max(
          marker.startSeconds,
          sourceStart,
        );
        const retainedEndSeconds: number = Math.min(
          marker.endSeconds,
          sourceEnd,
        );
        if (
          isPoint
            ? marker.startSeconds < sourceStart ||
              (marker.startSeconds !== sourceStart &&
                marker.startSeconds >= sourceEnd)
            : collapsed
              ? marker.startSeconds > sourceStart ||
                marker.endSeconds <= sourceStart
              : retainedStartSeconds >= retainedEndSeconds
        )
          continue;

        const outputStartSeconds: number = Math.min(
          outputEnd,
          entry.start + (retainedStartSeconds - sourceStart) / rate,
        );
        markers.push({
          id: marker.id,
          label: marker.label,
          startSeconds: marker.startSeconds,
          endSeconds: marker.endSeconds,
          entry: entry.entry,
          shot: entry.shot,
          retainedStartSeconds,
          retainedEndSeconds,
          outputStartSeconds,
          outputEndSeconds: isPoint
            ? outputStartSeconds
            : retainedEndSeconds === sourceEnd
              ? outputEnd
              : Math.min(
                  outputEnd,
                  entry.start + (retainedEndSeconds - sourceStart) / rate,
                ),
        });
      }
    }

    return markers.sort(
      (
        a: IAutoMoviePlaybackEditorialMarker,
        b: IAutoMoviePlaybackEditorialMarker,
      ): number =>
        a.outputStartSeconds - b.outputStartSeconds ||
        a.entry - b.entry ||
        AutoMovieEngineText.compareCodeUnits(a.id, b.id),
    );
  }
}
