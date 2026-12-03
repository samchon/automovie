import {
  AutoMovieEngineKeyframeSearch,
  AutoMovieEngineMotionSampling,
} from "@automovie/engine";
import type {
  AutoMovieMotionHumanTimingPause,
  IAutoMovieBodyMeasure,
  IAutoMovieMotionClock,
  IAutoMovieMotionClockInstant,
  IAutoMovieMotionClockPhase,
  IAutoMovieMotionCycle,
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPhasesBeats,
  IAutoMovieMotionHumanPhasesScaled,
  IAutoMovieMotionHumanVariation,
  IAutoMovieMotionInfluence,
  IAutoMovieMotionManner,
  IAutoMovieMotionPhases,
  IAutoMovieMotionPhasesAt,
  IAutoMovieMotionPhasesCycleSpan,
} from "@automovie/interface";

import { HUMAN_TIMING_PAUSES } from "../compose/internal/HUMAN_TIMING_PAUSES";
import { MOTION_CLOCK_END } from "../compose/internal/MOTION_CLOCK_END";
import { MOTION_CLOCK_START } from "../compose/internal/MOTION_CLOCK_START";
import { motionClockPhrase } from "../compose/internal/motionClockPhrase";
import { motionClockSequence } from "../compose/internal/motionClockSequence";
import { motionManner } from "../compose/internal/motionManner";
import { motionMannerTime } from "../compose/internal/motionMannerTime";
import { AutoMovieMotionHumanRefusal } from "../law/AutoMovieMotionHumanRefusal";
import { AutoMovieMotionHumanVariation } from "./AutoMovieMotionHumanVariation";

/**
 * Times a person's action: lays out its phases on one clock, so every part of
 * the body, a held prop and a partner move on the same named instants.
 *
 * Every law starts here. Use `of` for one reach to a contact and back (take a
 * cup, press a button, touch a face), and `sequence` for any other shape (a
 * throw's wind-up, stride and release; a climb's rungs). Read the result
 * through its members: `time` for an instant's second, `ratio` for
 * minimum-jerk progress between two instants, `influence` for a modifier's weight window,
 * and `shape` for a value keyed at instants (a joint angle that rises and
 * falls). For a value driven by something other than time (an arch that
 * follows a hand's angle), use `prepareProgress`. Name instants, never shares or
 * seconds, in every command that takes the phases.
 *
 * A phase's length may be seconds; an aimed movement (`IAutoMovieMotionHumanPhasesAimed`:
 * its distance and the target's width, timed by Fitts's law); a movement in
 * free space (`IAutoMovieMotionHumanPhasesTransport`: its distance); a span
 * of another entity's cycle (`IAutoMovieMotionPhasesCycleSpan`: posting on a
 * horse's stride, pedalling); a body-scaled length
 * (`IAutoMovieMotionHumanPhasesScaled`); or the second the phase must end at
 * (`IAutoMovieMotionPhasesAt`: a catch's contact at an intercept). An
 * `action-tempo` length takes the action's time scale alone when a movement
 * must keep its resulting seconds under the rest of the performer's manner.
 *
 * For `type: "scaled"`, choose `hipHeight`, `legLength` or `stature` in
 * `by`. Set `reference` to that measurement in metres and `duration` to the
 * phase length in seconds at that size. The length before manner is
 * `duration * sqrt(measure / reference)`. Leg length is thigh plus shank,
 * from hip joint to ankle. Body scaling adds no skill variation.
 *
 * Variation: the performer's skill times an aimed or transported phase by
 * its own Fitts law (`AutoMovieMotionHumanVariation.accuracy` and
 * `transport`: a novice slower, an elite faster), and a ranged phase is its
 * range read at the skill with the performer's style and the instance's
 * scatter (`AutoMovieMotionHumanVariation.quantity`). The manner then scales
 * every moving phase, a timed or ranged one included, by its tempo and
 * stretches the holds (the `still` phases) by its hold factor. A fixed, cycle
 * or pinned phase keeps its length, and the phases before a pinned one absorb
 * their variation. The same seed gives the same phases. Progress between
 * instants, an influence's ramps and a shape's spans are minimum-jerk (Flash
 * and Hogan 1985).
 *
 * The example lays out a cup pick-up: a 0.4 m approach, a half-second hold
 * and a release as long as the approach, then reads where the hand is between
 * the approach and the contact.
 *
 * @example
 *   const phases = AutoMovieMotionHumanPhases.of(context, {
 *     approach: { type: "transport", reach: 0.4 },
 *     hold: 0.5,
 *   });
 *   const contact: number = phases.time("contact"); // seconds from the start
 *   const halfway: number = phases.ratio("approach", "contact")(
 *     contact / 2,
 *   ); // minimum-jerk progress in [0, 1]
 */
export namespace AutoMovieMotionHumanPhases {
  /**
   * Lays out one reach to a contact and back on one clock: an optional wait,
   * the approach, a hold and the release.
   *
   * Use it for any action that goes to one contact and comes back; for any
   * other shape use {@link sequence}. The release takes the approach's length
   * when absent; the wait and the hold are none when absent. The instants are
   * `start`, `approach`, `contact`, `release` and `end`, the clock phrase's
   * `strokeStart`, `stroke` and `strokeEnd` by their other names, so a partner
   * or an interrupt may name either; each of `names` (`{ contact: "offered" }`)
   * is one more name for its instant and one more event. The events are the
   * phrase's instants and these names.
   *
   * @param context The action's context, whose performer, manner draws and
   *   tempo time the moving phases.
   * @param spec The phases.
   * @returns The phases on one clock.
   * @throws {AutoMovieMotionHumanRefusal} `parameter`: on a negative length
   *   (axis `spec.<phase>`), a scaled `duration` below zero or `reference` at
   *   or below zero (axis `spec.<phase>.<field>`), when every length is 0
   *   (axis `spec`), on a name that repeats an instant (axis
   *   `spec.names.<instant>`), or on a cycle span that does not close after it
   *   opens (axis `spec.<phase>.end`);
   *   `participant` on a cycle span whose entity or cycle the context cannot
   *   read, or whose cycle stops first (axis `spec.<phase>`). Each refusal's
   *   `fix` names the repair: a length of 0 or more seconds, an approach with
   *   length, an added name no instant takes.
   */
  export function of<Alias extends string = never>(
    context: IAutoMovieMotionHumanActionContext,
    spec: IAutoMovieMotionHumanPhases.ISpec<Alias>,
  ): IAutoMovieMotionHumanPhases<IAutoMovieMotionHumanPhases.Instant | Alias> {
    const wait: number = given("spec.wait", spec.delay ?? 0);
    const hold: number = given("spec.hold", spec.hold ?? 0);
    const modifiers: IAutoMovieMotionManner.IModifiers = motionManner(
      context,
      spec.manner,
    );
    const approachLength: IAutoMovieMotionHumanPhases.Length =
      spec.release === undefined &&
      typeof spec.approach === "object" &&
      spec.approach.type === "scaled"
        ? scaled(context, "spec.approach", spec.approach)
        : spec.approach;
    // The phrase's `strokeStart` opens the approach and its `relax` the
    // release.
    const lengths: readonly IAxis[] = [
      {
        opening: "strokeStart",
        axis: "spec.approach",
        length: approachLength,
      },
      {
        opening: "relax",
        axis: spec.release === undefined ? "spec.approach" : "spec.release",
        length: spec.release ?? approachLength,
      },
    ];
    const { clock, uses }: ITimed = timed(
      context,
      lengths,
      (durations: readonly number[]): IAutoMovieMotionClock => {
        const [approach, release] = durations as readonly [number, number];
        if (wait + approach + hold + release === 0)
          throw new AutoMovieMotionHumanRefusal({
            kind: "parameter",
            axis: "spec",
            value: spec,
            reason: "the phases have no length at all",
            fix: "give the approach a positive length in seconds or as a timed movement",
          });
        return motionMannerTime(
          motionClockPhrase({
            prepare: wait,
            attack: approach,
            follow: hold,
            retract: release,
          }),
          modifiers,
          { holds: ["start", "stroke"], fixed: fixedLengths(lengths) },
        );
      },
    );
    return read(clock, {
      aliases: [
        ...ALIASES,
        ...named(
          "spec.names",
          spec.names ?? {},
          clock,
          ["start", "approach", "contact", "release", "end"],
          reachInstant,
        ),
      ],
      silent: [],
      uses,
    });
  }

  /**
   * Lays out named phases in order on one clock, for an action whose shape is
   * not a single reach (a climb's rungs, a throw's wind-up, stride and
   * release).
   *
   * Use it for every action that is not a single reach. Each phase's name is
   * an instant at its opening second, `start` opens the first and `end` closes
   * the last, so the instants are the running sum of the lengths; mark a
   * first phase `event: false` so it does not repeat `start` as an event. The
   * manner scales the moving phases by its tempo and the `still` phases by its
   * hold factor, as {@link of} does; a `fixed` phase keeps its seconds. A
   * phase with `event: false` is an instant but no event, and each of `names`
   * is one more name for its instant.
   *
   * @param context The action's context, whose performer, manner draws and
   *   tempo time the moving phases.
   * @param props The phases in order.
   * @returns The phases, whose instants are the given names, `start`, `end`
   *   and the added names.
   * @throws {AutoMovieMotionHumanRefusal} `parameter`: on a repeated or
   *   reserved name (axis `phases[i].name`), a negative length (axis
   *   `phases[i].length`), a scaled `duration` below zero or `reference` at
   *   or below zero (axis `phases[i].length.<field>`), phases of no length
   *   at all (axis `phases`), a name that repeats an instant (axis
   *   `names.<instant>`), or a cycle span that does not close after it opens
   *   (axis `phases[i].length.end`);
   *   `participant` on a cycle span whose entity or cycle the context cannot
   *   read, or whose cycle stops first (axis `phases[i].length`); `parameter`
   *   on a phase pinned to end before it opens (axis `phases[i].length`).
   */
  export function sequence<
    Name extends string,
    Alias extends string = never,
  >(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanPhases.ISequence<Name, Alias>,
  ): IAutoMovieMotionHumanPhases<Name | "start" | "end" | Alias> {
    const lengths: IAxis[] = props.phases.map(
      (phase: IAutoMovieMotionHumanPhases.IPhase<Name>, i: number): IAxis => {
        const reserved: boolean =
          phase.name === MOTION_CLOCK_START || phase.name === MOTION_CLOCK_END;
        if (
          reserved ||
          props.phases
            .slice(0, i)
            .some(
              (earlier: IAutoMovieMotionHumanPhases.IPhase<Name>): boolean =>
                earlier.name === phase.name,
            )
        )
          throw new AutoMovieMotionHumanRefusal({
            kind: "parameter",
            axis: `phases[${i}].name`,
            value: phase.name,
            reason: reserved
              ? `"${phase.name}" is an instant every clock has`
              : `"${phase.name}" names an earlier phase too`,
            fix: "give each phase its own name other than start and end",
          });
        return {
          opening: phase.name,
          axis: `phases[${i}].length`,
          length: phase.length,
        };
      },
    );
    const holds: string[] = props.phases.flatMap(
      (phase: IAutoMovieMotionHumanPhases.IPhase<Name>): string[] =>
        phase.still === true ? [phase.name] : [],
    );
    const fixed: string[] = props.phases.flatMap(
      (phase: IAutoMovieMotionHumanPhases.IPhase<Name>): string[] =>
        phase.still !== true && phase.fixed === true ? [phase.name] : [],
    );
    const silent: string[] = props.phases.flatMap(
      (phase: IAutoMovieMotionHumanPhases.IPhase<Name>): string[] =>
        phase.event === false ? [phase.name] : [],
    );
    const modifiers: IAutoMovieMotionManner.IModifiers = motionManner(
      context,
      props.manner,
    );
    const { clock, uses }: ITimed = timed(
      context,
      lengths,
      (durations: readonly number[]): IAutoMovieMotionClock => {
        const phases: IAutoMovieMotionClockPhase[] = lengths.map(
          (axis: IAxis, i: number): IAutoMovieMotionClockPhase => ({
            name: axis.opening,
            duration: durations[i]!,
          }),
        );
        if (
          phases.every(
            (p: IAutoMovieMotionClockPhase): boolean => p.duration === 0,
          )
        )
          throw new AutoMovieMotionHumanRefusal({
            kind: "parameter",
            axis: "phases",
            value: props.phases.length,
            reason: "the phases have no length at all",
            fix: "give at least one phase a positive length in seconds or as a timed movement",
          });
        return motionMannerTime(motionClockSequence(phases), modifiers, {
          holds,
          fixed: [...fixed, ...fixedLengths(lengths)],
        });
      },
    );
    return read(clock, {
      aliases: named(
        "names",
        props.names ?? {},
        clock,
        [],
        (instant: string): string => instant,
      ),
      silent,
      uses,
    });
  }

  /**
   * Split a measured duration into authored shares before laying out phases.
   *
   * Shares are independent and may overlap or extend beyond the duration.
   * Each resulting phase still takes its own fixed, moving or holding timing.
   */
  export function partition<const Shares extends readonly number[]>(
    duration: number,
    shares: Shares,
  ): { -readonly [Index in keyof Shares]: number } {
    return shares.map((share: number): number => duration * share) as {
      -readonly [Index in keyof Shares]: number;
    };
  }

  /**
   * Allocate an opening inside the total and retain at least the minimum tail.
   *
   * An opening that exhausts the total is clipped. A positive minimum can
   * extend the tail beyond the nominal total, such as a mandatory rest. The
   * clipping follows OpenTimelineIO `TimeRange::clamped` (`363d71e`,
   * `src/opentime/timeRange.h`).
   */
  export function fit(
    total: number,
    opening: number,
    minimum: number = 0,
  ): IAutoMovieMotionHumanPhases.IFittedDuration {
    return {
      opening: Math.min(opening, total),
      remaining: Math.max(minimum, total - opening),
    };
  }

  /** Read the elapsed seconds between two named clock instants. */
  export function span<Instant extends string>(
    phases: IAutoMovieMotionPhases<Instant>,
    start: NoInfer<Instant>,
    end: NoInfer<Instant>,
  ): number {
    return phases.time(end) - phases.time(start);
  }

  /**
   * Prepare numbered events and advancing keys for repeated authored legs.
   *
   * Each arrival can hold its value until the next departure. Keys that do
   * not advance beyond the preceding authored key are excluded after timing.
   * Patterned event schedules follow Godot's `Animation::track_get_key_indices_in_range`
   * looped key ranges (`7c97c297`, `scene/resources/animation.cpp`).
   */
  export function repeat<Value>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanPhases.IRepeatedSpec<Value>,
  ): IAutoMovieMotionHumanPhases.IRepeated<Value> {
    const count: number = AutoMovieMotionHumanRefusal.Bound.integer(
      "count",
      props.count,
    );
    const hold: number | undefined = props.hold === undefined
      ? undefined
      : AutoMovieMotionHumanRefusal.Bound.least("hold", props.hold, 0, "s");
    const cycle: readonly IRepeatedLeg<Value>[] = Array.from(
      { length: count },
      (_, index: number): IRepeatedLeg<Value>[] => props.steps.map(
        (step: IAutoMovieMotionHumanPhases.IRepeatedStep<Value>): IRepeatedLeg<Value> => ({
          ...step,
          leave: `${step.leave}${index + 1}`,
          arrive: `${step.arrive}${index + 1}`,
          hold: (step.seconds === 0 ? hold : undefined) ?? step.hold ?? 0,
        }),
      ),
    ).flat();
    const phases: IAutoMovieMotionHumanPhases<string> = sequence(context, {
      ...(props.manner === undefined ? {} : { manner: props.manner }),
      phases: [
        props.enter,
        ...cycle.flatMap(
          (step: IRepeatedLeg<Value>): IAutoMovieMotionHumanPhases.IPhase<string>[] => [
            { name: step.leave, length: step.seconds },
            { name: step.arrive, length: step.hold, still: true },
          ],
        ),
        ...(props.release === undefined ? [] : [props.release]),
        { name: props.end, length: 0 },
      ],
    });
    const keys: IAutoMovieMotionHumanPhases.IRepeatedKey<Value>[] = [];
    let previous: number | undefined;
    function key(time: string, value: Value): void {
      const current: number = phases.time(time);
      if (previous === undefined || current > previous) keys.push({ time, value });
      previous = current;
    }
    if (props.first !== undefined) key(cycle[0]!.leave, props.first);
    for (const [index, step] of cycle.entries()) {
      key(step.arrive, step.key);
      if (step.hold !== 0)
        key(cycle[index + 1]?.leave ?? props.release?.name ?? props.end, step.key);
    }
    if (props.last !== undefined) key(props.end, props.last);
    return { phases, keys };
  }

  /**
   * The seconds of a named pause (`AutoMovieMotionHumanTimingPause`), the
   * length a screenplay names for a hold or a short phase: `none` no time,
   * `brief` an interrupt's smooth blend, `beat` one swing of a wave, `long` a
   * held pose. Use it as a still phase's `length` in `sequence`. Skill and seed
   * change nothing. No refusal.
   *
   * @param name The pause's name.
   * @returns Its seconds.
   */
  export function pause(name: AutoMovieMotionHumanTimingPause): number {
    switch (name) {
      case "none":
        return HUMAN_TIMING_PAUSES.none;
      case "brief":
        return HUMAN_TIMING_PAUSES.brief;
      case "beat":
        return HUMAN_TIMING_PAUSES.beat;
      case "long":
        return HUMAN_TIMING_PAUSES.long;
    }
  }

  /**
   * Progress through a span of a scalar other than time: 0 at `from`, 1 at
   * `to`, held beyond both, and minimum-jerk (Flash and Hogan 1985) or linear
   * between. A shape driven by an angle or a distance reads it as phases read
   * a share of time, and the span may run either way.
   *
   * Use it to drive a shape by a joint angle or a distance, such as a hand
   * that opens as a door swings; for a share of time, use the phases' own
   * `share`. Skill and seed change nothing.
   *
   * @param props The span's two ends and the profile.
   * @returns The reader of a value: its progress, in [0, 1].
   * @throws {AutoMovieMotionHumanRefusal} `parameter` (axis `to`) when the
   *   span's ends are equal: give the span two different ends.
   */
  export function prepareProgress(
    props: Omit<IAutoMovieMotionHumanPhases.IProgress, "value">,
  ): (value: number) => number {
    const { from, to } = props;
    if (to === from)
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "to",
        value: to,
        reason: `the span opens and closes at ${to}`,
        fix: "give the span two different ends",
      });
    const length: number = to - from;
    const linear: boolean = props.shape === "linear";
    const { share } = AutoMovieEngineMotionSampling.prepareMinimumJerk();
    return (value: number): number => {
      const u: number = Math.min(1, Math.max(0, (value - from) / length));
      return linear ? u : share(u);
    };
  }

  /**
   * Prepare beat, bar and accent times from a tempo or cue track.
   *
   * At a fixed tempo, beat `k` from zero falls at `offset + k * (60 / bpm)`.
   * A cue source reads the first `count` matching events in track order and
   * subtracts the action's film offset. Cues up to 1 ns before the start are
   * placed at zero. `exact` (default) retains these times. `regularized`
   * spaces beats evenly between the first and last selected cues.
   * The first beat opens a bar. Accent positions are one-based within a bar.
   *
   * Use each span as a phase length. To sample its phase, call
   * `prepareProgress` with `from` and `to` set to its two beat times and
   * `shape: "linear"`.
   *
   * Modeled on Tone.js `b48d299`, `Tone/core/clock/Transport.ts`.
   *
   * @param context The action's film offset and cue-track reader.
   * @param props The source, meter, accents and count.
   * @returns Beat, bar and accent times in action seconds, and consecutive spans.
   * @throws {AutoMovieMotionHumanRefusal} `parameter` for a nonpositive tempo,
   *   an invalid count, meter or accent, or a nonpositive beat interval.
   *   A cue source refuses with `participant` for a missing track or no
   *   matching cues from the start, and `parameter` for too few matches.
   */
  export function beats(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanPhases.IBeats,
  ): IAutoMovieMotionHumanPhasesBeats {
    const meter: number = props.meter ?? 4;
    const accents: readonly number[] = props.accents ?? [1];
    for (const [axis, value] of [
      ["count", props.count],
      ["meter", meter],
    ] as const)
      if (!(Number.isInteger(value) && value >= 1))
        throw new AutoMovieMotionHumanRefusal({
          kind: "parameter",
          axis,
          value,
          feasible: {
            kind: "range",
            minimum: 1,
            maximum: null,
            unit: "beats",
            whole: true,
          },
          reason: `the clock reads ${value} as its ${axis}, which is no whole number of beats`,
          fix: `give a whole ${axis} of at least 1`,
        });
    accents.forEach((accent: number, i: number): void => {
      if (!(Number.isInteger(accent) && accent >= 1 && accent <= meter))
        throw new AutoMovieMotionHumanRefusal({
          kind: "parameter",
          axis: `accents[${i}]`,
          value: accent,
          feasible: { kind: "range", minimum: 1, maximum: meter, unit: "beats" },
          reason: `beat ${accent} is no beat of a ${meter}-beat bar`,
          fix: "accent a beat of the bar, counted from 1",
        });
    });
    const { source, count } = props;
    const beats: readonly number[] = beatTimes(context, source, count);
    const bars: number[] = [];
    const accented: number[] = [];
    const spans: number[] = [];
    for (const [k, time] of beats.entries()) {
      const position: number = k % meter;
      if (position === 0) bars.push(time);
      if (accents.includes(position + 1)) accented.push(time);
      if (k === 0) continue;
      const previous: number = beats[k - 1]!;
      const span: number = time - previous;
      if (!(span > 0))
        throw new AutoMovieMotionHumanRefusal({
          kind: "parameter",
          axis: "beat interval",
          value: span,
          feasible: {
            kind: "range",
            minimum: 0,
            maximum: null,
            open: "minimum",
            unit: "s",
          },
          reason: `beat ${k + 1} at ${time} s must follow beat ${k} at ${previous} s`,
          fix:
            source.type === "tempo"
              ? "choose a tempo and offset that put each beat at a later second"
              : "give the cue track a later instant for each successive beat",
        });
      spans.push(span);
    }
    return { beats, bars, accents: accented, spans };
  }

  /**
   * Place a fixed lead-in before each beat and hold after the last one.
   *
   * The first beat needs a positive lead from the action start. The last
   * interval sets the tail length, or the given BPM when there is one beat.
   * The lead-ins name `lift1`, `lift2`, and so on, and the cues name `beat1`,
   * `beat2`, and so on. Action tempo and manner leave their seconds fixed.
   */
  export function beatSequence(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanPhases.IBeatSequenceSpec,
  ): IAutoMovieMotionHumanPhases.IBeatSequence {
    const nominal: number = 60 / props.bpm;
    const { beats: times, spans }: IAutoMovieMotionHumanPhasesBeats = beats(
      context,
      {
        source: props.source ?? { type: "tempo", bpm: props.bpm, offset: nominal },
        count: props.count,
      },
    );
    const first: number = AutoMovieMotionHumanRefusal.Bound.above(
      "first beat",
      times[0]!,
      0,
      "s",
    );
    const lead: number = AutoMovieMotionHumanRefusal.Bound.within(
      "lead",
      props.lead,
      0,
      1,
    );
    const windows: IAutoMovieMotionHumanPhases.IBeatWindow[] = [];
    const lengths: IAutoMovieMotionHumanPhases.IPhase<string>[] = [];
    let previous: string = "ready";
    for (const [index, time] of times.entries()) {
      const window: IAutoMovieMotionHumanPhases.IBeatWindow = {
        leave: `lift${index + 1}`,
        time: `beat${index + 1}`,
      };
      lengths.push(
        {
          name: previous,
          length: {
            type: "at",
            time: time - (spans[index - 1] ?? first) * lead,
          },
          event: index !== 0,
        },
        { name: window.leave, length: { type: "at", time }, event: false },
      );
      windows.push(window);
      previous = window.time;
    }
    lengths.push({
      name: previous,
      length: spans.at(-1) ?? nominal,
      fixed: true,
    });
    return {
      phases: sequence(context, {
        phases: lengths,
        ...(props.finish === undefined ? {} : { names: { [previous]: props.finish } }),
      }),
      windows,
    };
  }
}

interface IRepeatedLeg<
  Value,
> extends IAutoMovieMotionHumanPhases.IRepeatedStep<Value> {
  hold: number;
}

/*
 * A music clock's beat seconds, from the action's start: a tempo's closed
 * form, or a cue track's instants as they fall or evened to their mean
 * interval, as the dance laws' beat clock reads a locked track (ported from
 * `exercise/internal/prepareDanceBeats.ts`).
 */
function beatTimes(
  context: IAutoMovieMotionHumanActionContext,
  source: IAutoMovieMotionHumanPhases.IBeatSource,
  count: number,
): number[] {
  if (source.type === "tempo") {
    if (!(source.bpm > 0))
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "source.bpm",
        value: source.bpm,
        feasible: {
          kind: "range",
          minimum: 0,
          maximum: null,
          unit: "bpm",
          open: "minimum",
        },
        reason: `a tempo of ${source.bpm} beats per minute puts no beat after another`,
        fix: "give a positive tempo",
      });
    const offset: number = source.offset ?? 0;
    const period: number = 60 / source.bpm;
    const times: number[] = new Array<number>(count);
    times[0] = offset;
    for (let k: number = 1; k < count; ++k) times[k] = offset + k * period;
    return times;
  }
  const event: string = source.event ?? "beat";
  const offset: number = context.offset;
  const earliest: number = offset - 1e-9;
  const cues: number[] = [];
  for (const cue of context.cue(source.entity)) {
    if (!(cue.name === event && cue.time >= earliest)) continue;
    // Keep the Dance clock's allowance for roundoff at the action boundary.
    cues.push(Math.max(0, cue.time - offset));
    if (cues.length === count) break;
  }
  if (cues.length === 0)
    throw new AutoMovieMotionHumanRefusal({
      kind: "participant",
      axis: "source.entity",
      value: source.entity,
      reason: `the cue track "${source.entity}" publishes no "${event}" from the action's start`,
      fix: "name a track that publishes the event after the start, or give a tempo",
    });
  if (count > cues.length)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "count",
      value: count,
      feasible: { kind: "range", minimum: 1, maximum: cues.length, unit: "beats" },
      reason: `the cue track "${source.entity}" holds ${cues.length} "${event}" instants from the start, fewer than the ${count} read`,
      fix: "read fewer beats, or give a tempo",
    });
  if (source.mode === "regularized" && count > 2) {
    const first: number = cues[0]!;
    const period: number = (cues[count - 1]! - first) / (count - 1);
    for (let k: number = 1; k < count - 1; ++k) cues[k] = first + k * period;
  }
  return cues;
}

/*
 * What the readers add to a clock: each alias with the instant it names, the
 * instants that emit no event, and the variation reads to report.
 */
interface IReadProps {
  aliases: readonly IAlias[];
  silent: readonly string[];
  uses: readonly IAutoMovieMotionHumanVariation.IUse[];
}

/* One more name for an instant of the clock. */
interface IAlias {
  name: string;
  instant: string;
}

/*
 * The phases' readers on a clock: each instant by its own name or an alias
 * for it, the clock's events less the silent ones, with an event for each
 * alias at its instant's share, and the influence over two instants.
 */
function read<Instant extends string>(
  clock: IAutoMovieMotionClock,
  props: IReadProps,
): IAutoMovieMotionHumanPhases<Instant> {
  // The instant an alias names, or the instant itself: an authored name is
  // resolved here alone.
  function name(instant: Instant): string {
    return (
      props.aliases.find((alias: IAlias): boolean => alias.name === instant)
        ?.instant ?? instant
    );
  }
  function at(instant: Instant): number {
    return clock.time(name(instant));
  }
  return {
    clock,
    end: clock.end,
    ...(props.uses.length === 0 ? {} : { uses: props.uses }),
    time: at,
    ratio: (start: Instant, end: Instant): ((t: number) => number) =>
      clock.ratio(name(start), name(end)),
    linear: (start: Instant, end: Instant): ((t: number) => number) =>
      clock.linear(name(start), name(end)),
    events: (): IAutoMovieMotionEvent[] => {
      const events: IAutoMovieMotionEvent[] = clock
        .events()
        .filter(
          (event: IAutoMovieMotionEvent): boolean =>
            !props.silent.includes(event.name),
        );
      return [
        ...events,
        ...props.aliases.map(
          (alias: IAlias): IAutoMovieMotionEvent => ({
            name: alias.name,
            time: clock.time(alias.instant),
          }),
        ),
      ].sort(
        (a: IAutoMovieMotionEvent, b: IAutoMovieMotionEvent): number =>
          a.time - b.time,
      );
    },
    influence: (
      spec: IAutoMovieMotionPhases.IInfluence<Instant>,
    ): IAutoMovieMotionInfluence => influence(at, spec),
    shape: (
      spec: IAutoMovieMotionPhases.IShape<Instant>,
    ): ((t: number) => number) => prepareShape(at, spec),
  };
}

/*
 * A scalar keyed at instants: the first value until the first key, the last
 * from the last key, minimum-jerk between consecutive keys, each key's second
 * resolved once; refused with no key or with a key before the one listed
 * before it.
 */
function prepareShape<Instant extends string>(
  at: (instant: Instant) => number,
  spec: IAutoMovieMotionPhases.IShape<Instant>,
): (t: number) => number {
  if (spec.keys.length === 0)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "keys",
      value: 0,
      feasible: { kind: "range", minimum: 1, maximum: null, unit: "", whole: true },
      reason: "a shape has no key",
      fix: "give the shape at least one value at an instant",
    });
  const keys: readonly IShapeKey[] = spec.keys.reduce(
    (
      earlier: readonly IShapeKey[],
      key: IAutoMovieMotionPhases.IKey<Instant>,
      i: number,
    ): readonly IShapeKey[] => {
      const time: number = at(key.time);
      const before: number | undefined = earlier[i - 1]?.time;
      if (before !== undefined && time < before)
        throw new AutoMovieMotionHumanRefusal({
          kind: "parameter",
          axis: `keys[${i}].time`,
          value: key.time,
          feasible: {
            kind: "range",
            minimum: before,
            maximum: null,
            unit: "s",
          },
          reason: `"${key.time}" falls at ${time} s, before the key listed before it at ${before} s`,
          fix: "list the keys in the order their instants fall",
        });
      return [
        ...earlier,
        { time, value: key.value, stops: key.through === false },
      ];
    },
    [],
  );
  // Each key's rate: 0 at the ends, at a turning point, beside a tie or a
  // step, and where the author stops; otherwise the weighted harmonic mean of
  // the two secants (Fritsch and Butland 1984), which keeps every span within
  // its two keys.
  const rates: readonly number[] = keys.map(
    (key: IShapeKey, i: number): number => {
      if (i === 0 || i === keys.length - 1 || key.stops) return 0;
      const before: IShapeKey = keys[i - 1]!;
      const after: IShapeKey = keys[i + 1]!;
      const h0: number = key.time - before.time;
      const h1: number = after.time - key.time;
      if (!(h0 > 0 && h1 > 0)) return 0;
      const d0: number = (key.value - before.value) / h0;
      const d1: number = (after.value - key.value) / h1;
      if (!(d0 * d1 > 0)) return 0;
      const w0: number = 2 * h1 + h0;
      const w1: number = h1 + 2 * h0;
      return (w0 + w1) / (w0 / d0 + w1 / d1);
    },
  );
  const spans: readonly ((u: number) => number)[] = keys
    .slice(1)
    .map((after: IShapeKey, i: number): ((u: number) => number) => {
      const before: IShapeKey = keys[i]!;
      return prepareQuintic(
        before.value,
        after.value,
        rates[i]!,
        rates[i + 1]!,
        after.time - before.time,
      );
    });
  function timeAt(index: number): number {
    return keys[index]!.time;
  }
  const after: (t: number) => number =
    AutoMovieEngineKeyframeSearch.prepareFirstAfter(keys.length, timeAt);
  return (t: number): number => {
    // The last key at or before the second; the first when none is.
    const i: number = Math.max(0, after(t) - 1);
    const { time, value } = keys[i]!;
    return i + 1 === keys.length || t <= time
      ? value
      : spans[i]!((t - time) / (timeAt(i + 1) - time));
  };
}

/* A shape's key: its second, its value and whether the author stops there. */
interface IShapeKey {
  time: number;
  value: number;
  stops: boolean;
}

/*
 * The quintic Hermite span from `a` to `b` over `h` seconds with the given
 * rates and no acceleration at either end, read at `u` along it; with both
 * rates 0 it is the minimum-jerk profile.
 */
function prepareQuintic(
  a: number,
  b: number,
  ra: number,
  rb: number,
  h: number,
): (u: number) => number {
  const change: number = b - a;
  return (u: number): number => {
    const u3: number = u * u * u;
    const u4: number = u3 * u;
    const u5: number = u4 * u;
    const rise: number = 10 * u3 - 15 * u4 + 6 * u5;
    return (
      a +
      change * rise +
      h *
        (ra * (u - 6 * u3 + 8 * u4 - 3 * u5) + rb * (-4 * u3 + 7 * u4 - 3 * u5))
    );
  };
}

/*
 * An influence over two instants, its ramps 0.1 of the window each and its
 * peak 1 when absent, refused when the window is empty, the ramps do not fit
 * it or the peak leaves [0, 1].
 */
function influence<Instant extends string>(
  at: (instant: Instant) => number,
  spec: IAutoMovieMotionPhases.IInfluence<Instant>,
): IAutoMovieMotionInfluence {
  const start: number = at(spec.start);
  const end: number = at(spec.end);
  const window: number = end - start;
  if (window <= 0)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "end",
      value: spec.end,
      feasible: {
        kind: "range",
        minimum: start,
        maximum: null,
        unit: "s",
        open: "minimum",
      },
      reason: `"${spec.end}" falls at ${end} s, not after "${spec.start}" at ${start} s`,
      fix: "close the window at an instant after the one that opens it",
    });
  const rise: number = spec.rise ?? RAMP * window;
  const fall: number = spec.fall ?? RAMP * window;
  for (const [axis, ramp, other] of [
    ["rise", rise, fall],
    ["fall", fall, rise],
  ] as const)
    if (ramp < 0 || ramp + other > window)
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis,
        value: ramp,
        feasible: {
          kind: "range",
          minimum: 0,
          maximum: Math.max(0, window - other),
          unit: "s",
        },
        reason: `the ramps take ${rise} s and ${fall} s of a ${window} s window`,
        fix: "shorten the ramps to fit the window together",
      });
  const peak: number = spec.peak ?? 1;
  if (!(peak >= 0 && peak <= 1))
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "peak",
      value: peak,
      feasible: { kind: "range", minimum: 0, maximum: 1, unit: "" },
      reason: `a weight of ${peak} leaves [0, 1]`,
      fix: "give a peak weight from 0 to 1",
    });
  return { start, end, rise, fall, peak };
}

/*
 * The added names with the instant each names on the clock, each refused on its
 * axis when it repeats an instant of the clock or another added name.
 */
function named(
  axis: string,
  names: Readonly<Partial<Record<string, string>>>,
  clock: IAutoMovieMotionClock,
  instants: readonly string[],
  instantOf: (instant: string) => string,
): IAlias[] {
  const entries: readonly [string, string | undefined][] =
    Object.entries(names);
  return entries.map(
    ([instant, alias]: [string, string | undefined], i: number): IAlias => {
      if (
        alias === undefined ||
        alias === MOTION_CLOCK_START ||
        alias === MOTION_CLOCK_END ||
        clock.instants.some(
          (i: IAutoMovieMotionClockInstant): boolean => i.name === alias,
        ) ||
        instants.some((name: string): boolean => name === alias) ||
        entries
          .slice(0, i)
          .some(
            ([, earlier]: [string, string | undefined]): boolean =>
              earlier === alias,
          )
      )
        throw new AutoMovieMotionHumanRefusal({
          kind: "parameter",
          axis: `${axis}.${instant}`,
          value: alias,
          reason: `"${alias}" already names an instant`,
          fix: "give each added name a word no instant of the phases takes",
        });
      return { name: alias, instant: instantOf(instant) };
    },
  );
}

/*
 * A phase's length as authored, keyed by the clock instant that opens it.
 */
interface IAxis {
  /*
   * The clock instant that opens the phase.
   */
  opening: string;

  /*
   * The props field the length came from, for refusals.
   */
  axis: string;

  /*
   * The length.
   */
  length: IAutoMovieMotionHumanPhases.Length;
}

/*
 * A phase whose length depends on the second it opens at: a cycle span, or a
 * phase pinned to end at a second.
 */
interface IAnchored {
  /*
   * The phase's seconds when it opens at an action second, never negative.
   */
  measure: (opening: number) => number;

  /*
   * Refuses the phase when it cannot open at that action second.
   */
  check: (opening: number) => void;
}

/*
 * A clock built from the phases' seconds, its anchored phases measured where
 * they open on it. An anchored phase depends only on the phases before it, so
 * the clock is rebuilt with every anchored phase measured on the clock before
 * until none changes, at most once per anchored phase beyond the first build;
 * each is then checked where it finally opens.
 */
function timed(
  context: IAutoMovieMotionHumanActionContext,
  lengths: readonly IAxis[],
  build: (durations: readonly number[]) => IAutoMovieMotionClock,
): ITimed {
  // Each phase's anchor, none for a phase of its own length.
  const anchors: readonly (IAnchored | undefined)[] = lengths.map(
    (axis: IAxis): IAnchored | undefined => anchor(context, axis),
  );
  // The first build opens every anchored phase at the action's start.
  const first: readonly IMeasured[] = lengths.map(
    (axis: IAxis, i: number): IMeasured => {
      const anchor: IAnchored | undefined = anchors[i];
      return anchor !== undefined
        ? { duration: anchor.measure(0), uses: [] }
        : measured(
            context,
            axis.axis,
            axis.length as Exclude<
              IAutoMovieMotionHumanPhases.Length,
              IAutoMovieMotionPhasesCycleSpan | IAutoMovieMotionPhasesAt
            >,
          );
    },
  );
  const count: number = anchors.filter(
    (anchor: IAnchored | undefined): boolean => anchor !== undefined,
  ).length;
  let durations: readonly number[] = first.map(
    (phase: IMeasured): number => phase.duration,
  );
  let clock: IAutoMovieMotionClock = build(durations);
  for (let pass: number = 0; pass < count; ++pass) {
    const next: readonly number[] = durations.map(
      (duration: number, i: number): number =>
        anchors[i]?.measure(clock.time(lengths[i]!.opening)) ?? duration,
    );
    const changed: boolean = next.some(
      (value: number, i: number): boolean => value !== durations[i],
    );
    durations = next;
    if (!changed) break;
    clock = build(durations);
  }
  anchors.forEach((anchor: IAnchored | undefined, i: number): void =>
    anchor?.check(clock.time(lengths[i]!.opening)),
  );
  return {
    clock,
    uses: first.flatMap(
      (phase: IMeasured): readonly IAutoMovieMotionHumanVariation.IUse[] =>
        phase.uses,
    ),
  };
}

/* A clock and the variation reads its phases made. */
interface ITimed {
  clock: IAutoMovieMotionClock;
  uses: readonly IAutoMovieMotionHumanVariation.IUse[];
}

/* A phase's seconds and the variation reads they made. */
interface IMeasured {
  duration: number;
  uses: readonly IAutoMovieMotionHumanVariation.IUse[];
}

/*
 * A phase's anchor: a cycle span's or a pinned phase's, none for a length of
 * its own.
 */
function anchor(
  context: IAutoMovieMotionHumanActionContext,
  axis: IAxis,
): IAnchored | undefined {
  const length: IAutoMovieMotionHumanPhases.Length = axis.length;
  if (typeof length !== "object") return undefined;
  if (length.type === "cycle") {
    const spanned: (start: number) => number = prepareSpan(
      axis.axis,
      length,
      cycle(context, axis.axis, length),
    );
    const offset: number = context.offset;
    return {
      measure: (opening: number): number => spanned(offset + opening),
      check: (): void => {},
    };
  }
  if (length.type === "at")
    return {
      measure: (opening: number): number =>
        Math.max(0, length.time - opening),
      check: (opening: number): void => {
        if (length.time < opening - 1e-9)
          throw new AutoMovieMotionHumanRefusal({
            kind: "parameter",
            axis: axis.axis,
            value: length,
            feasible: {
              kind: "range",
              minimum: opening,
              maximum: null,
              unit: "s",
            },
            reason: `the phase is pinned to end at ${length.time} s but opens at ${opening} s`,
            fix: "pin the phase to a second after it opens, or shorten the phases before it",
          });
      },
    };
  return undefined;
}

/*
 * The phases whose lengths already account for a time source. A cycle or
 * pin fixes their end, and an action-tempo phase already takes the occurrence's
 * tempo. Manner still scales ranged, aimed and free-space lengths.
 */
function fixedLengths(lengths: readonly IAxis[]): string[] {
  return lengths
    .filter(
      (axis: IAxis): boolean =>
        typeof axis.length === "object" &&
        (axis.length.type === "cycle" ||
          axis.length.type === "at" ||
          axis.length.type === "action-tempo"),
    )
    .map((axis: IAxis): string => axis.opening);
}

/*
 * A length's seconds other than an anchored phase's: as given; the
 * performer's time for an aimed or a free-space movement; or a declared range
 * read at the performer's skill, with every range read. A negative second is
 * refused on its axis.
 */
function measured(
  context: IAutoMovieMotionHumanActionContext,
  axis: string,
  length: Exclude<
    IAutoMovieMotionHumanPhases.Length,
    IAutoMovieMotionPhasesCycleSpan | IAutoMovieMotionPhasesAt
  >,
): IMeasured {
  if (typeof length === "number")
    return { duration: given(axis, length), uses: [] };
  if (length.type === "range") {
    const read: IAutoMovieMotionHumanVariation.IQuantified =
      AutoMovieMotionHumanVariation.quantity(context, { range: length.range });
    return { duration: given(axis, read.value), uses: [read.use] };
  }
  if (length.type === "scaled")
    return { duration: scaled(context, axis, length), uses: [] };
  if (length.type === "action-tempo")
    return { duration: given(axis, length.seconds * (context.tempo ?? 1)), uses: [] };
  const timed: IAutoMovieMotionHumanVariation.IAccurate =
    length.type === "aimed"
      ? AutoMovieMotionHumanVariation.accuracy(context, {
          distance: length.reach,
          target: length.target,
        })
      : AutoMovieMotionHumanVariation.transport(context, {
          distance: length.reach,
          target: 0,
        });
  return { duration: timed.duration, uses: timed.uses };
}

/*
 * The cycle a span reads, refused as `participant` when the context reads no
 * entity or the entity publishes no such cycle, and its shares refused when
 * the span does not close after it opens.
 */
function cycle(
  context: IAutoMovieMotionHumanActionContext,
  axis: string,
  span: IAutoMovieMotionPhasesCycleSpan,
): IAutoMovieMotionCycle {
  if (!(span.end > span.start))
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: `${axis}.end`,
      value: span.end,
      feasible: {
        kind: "range",
        minimum: span.start,
        maximum: null,
        unit: "",
        open: "minimum",
      },
      reason: `the span closes at share ${span.end}, not after it opens at ${span.start}`,
      fix: "close the span at a cycle share above the one it opens at",
    });
  const found: IAutoMovieMotionCycle | undefined = context
    .entity?.(span.entity)
    .cycle(span.cycle);
  if (found === undefined)
    throw new AutoMovieMotionHumanRefusal({
      kind: "participant",
      axis,
      value: span,
      reason:
        context.entity === undefined
          ? "the action's context reads no entity"
          : `"${span.entity}" publishes no cycle "${span.cycle}"`,
      fix: "give the phase in seconds, or perform it beside an entity that publishes the cycle",
    });
  return found;
}

/*
 * A cycle span's seconds from a film second: until the cycle, having reached
 * `start` at or after that second, reaches `end`. The cycle's unwrapped turns
 * (completed cycles plus phase) are inverted by Newton steps on its period,
 * exact at once for a constant period.
 */
function prepareSpan(
  axis: string,
  spec: IAutoMovieMotionPhasesCycleSpan,
  read: IAutoMovieMotionCycle,
): (start: number) => number {
  // The cycles turned by a second: completed cycles plus the phase.
  function turns(t: number): number {
    return read.count(t) + read.phase(t);
  }
  return (start: number): number => {
    const target: number = Math.ceil(turns(start) - spec.start - 1e-9) + spec.end;
    let t: number = start;
    for (let i: number = 0; i < NEWTON; ++i) {
      const left: number = target - turns(t);
      if (Math.abs(left) <= 1e-12) break;
      t += left * read.period(t);
    }
    if (!Number.isFinite(t))
      throw new AutoMovieMotionHumanRefusal({
        kind: "participant",
        axis,
        value: spec,
        reason: `the cycle "${spec.cycle}" of "${spec.entity}" stops before reaching share ${spec.end}`,
        fix: "give the phase in seconds, or end it within the cycle's turning",
      });
    return t - start;
  };
}

/**
 * Resolve a body's scaled phase length before laying out the clock.
 *
 * At equal Froude numbers, speed scales with the square root of length.
 * A geometrically similar displacement therefore takes time proportional to
 * that same square root. See Alexander (1984), doi:10.1177/027836498400300205.
 */
function scaled(
  context: IAutoMovieMotionHumanActionContext,
  axis: string,
  length: IAutoMovieMotionHumanPhasesScaled,
): number {
  if (!(length.reference > 0))
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: `${axis}.reference`,
      value: length.reference,
      feasible: {
        kind: "range",
        minimum: 0,
        maximum: null,
        unit: "m",
        open: "minimum",
      },
      reason: `a reference ${length.by} of ${length.reference} m scales no length`,
      fix: "give the reference body's measure in positive metres",
    });
  const duration: number = given(`${axis}.duration`, length.duration);
  if (duration === 0) return 0;
  const measure: IAutoMovieBodyMeasure = context.body.measure;
  const size: number =
    length.by === "legLength"
      ? measure.thigh + measure.shank
      : measure[length.by];
  return duration * Math.sqrt(size / length.reference);
}

/*
 * Seconds given for a phase, refused on its axis when negative.
 */
function given(axis: string, length: number): number {
  if (!(length >= 0))
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis,
      value: length,
      feasible: { kind: "range", minimum: 0, maximum: null, unit: "s" },
      reason: `a phase lasts ${length} s`,
      fix: "give the phase a length of 0 or more seconds",
    });
  return length;
}

/*
 * Each reach instant's name on the clock's phrase: the approach is its
 * attack, the contact its stroke and the release its retraction, whose
 * `relax` falls at `strokeEnd` with no hold after the contact's.
 */
function reachInstant(instant: string): string {
  switch (instant) {
    case "start":
      return MOTION_CLOCK_START;
    case "approach":
      return "strokeStart";
    case "contact":
      return "stroke";
    case "release":
      return "strokeEnd";
    case "end":
      return MOTION_CLOCK_END;
    default:
      return instant;
  }
}

/*
 * The reach instants named as events beside the phrase's own.
 */
const ALIASES: readonly IAlias[] = [
  { name: "approach", instant: "strokeStart" },
  { name: "contact", instant: "stroke" },
  { name: "release", instant: "strokeEnd" },
];

/*
 * An influence ramp's default share of its window.
 */
const RAMP: number = 0.1;

/*
 * The most Newton steps a cycle span's inversion takes; a constant period
 * needs one.
 */
const NEWTON: number = 16;
