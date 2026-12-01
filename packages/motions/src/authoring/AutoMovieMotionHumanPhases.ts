import { AutoMovieEngineMotionSampling } from "@automovie/engine";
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
  IAutoMovieScheduleCue,
} from "@automovie/interface";

import { motionManner } from "../compose/internal/motionManner";
import { AutoMovieMotionHumanRefusal } from "../law/AutoMovieMotionHumanRefusal";
import { AutoMovieMotionHumanVariation } from "./AutoMovieMotionHumanVariation";
import { MOTION_CLOCK_END } from "../compose/internal/MOTION_CLOCK_END";
import { MOTION_CLOCK_START } from "../compose/internal/MOTION_CLOCK_START";
import { motionClockPhrase } from "../compose/internal/motionClockPhrase";
import { motionClockSequence } from "../compose/internal/motionClockSequence";
import { HUMAN_TIMING_PAUSES } from "../compose/internal/HUMAN_TIMING_PAUSES";
import { motionMannerTime } from "../compose/internal/motionMannerTime";

/**
 * Times a person's action: lays out its phases on one clock, so every part of
 * the body, a held prop and a partner move on the same named instants.
 *
 * Every law starts here. Use `of` for one reach to a contact and back (take a
 * cup, press a button, touch a face), and `sequence` for any other shape (a
 * throw's wind-up, stride and release; a climb's rungs). Read the result
 * through its members: `at` for an instant's second, `share` for minimum-jerk
 * progress between two instants, `influence` for a modifier's weight window,
 * and `shape` for a value keyed at instants (a joint angle that rises and
 * falls). For a value driven by something other than time (an arch that
 * follows a hand's angle), use `progress`. Name instants, never shares or
 * seconds, in every command that takes the phases.
 *
 * A phase's length may be seconds; an aimed movement (`IAutoMovieMotionHumanPhasesAimed`:
 * its distance and the target's width, timed by Fitts's law); a movement in
 * free space (`IAutoMovieMotionHumanPhasesTransport`: its distance); a span
 * of another entity's cycle (`IAutoMovieMotionPhasesCycleSpan`: posting on a
 * horse's stride, pedalling); a length scaled to the body's size
 * (`IAutoMovieMotionHumanPhasesScaled`: seconds at a reference hip height,
 * leg length or stature, times the square root of the body's over the
 * reference's, Froude scaling); or the second the phase must end at
 * (`IAutoMovieMotionPhasesAt`: a catch's contact at an intercept).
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
 *   const contact: number = phases.at("contact"); // seconds from the start
 *   const halfway: number = phases.share(
 *     "approach",
 *     "contact",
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
   *   (axis `spec.<phase>`), when every length is 0 (axis `spec`), or on a
   *   name that repeats an instant (axis `spec.names.<instant>`), or a cycle
   *   span that does not close after it opens (axis `spec.<phase>.to`);
   *   `participant` on a cycle span whose entity or cycle the context cannot
   *   read, or whose cycle stops first (axis `spec.<phase>`). Each refusal's
   *   `fix` names the repair: a length of 0 or more seconds, an approach with
   *   length, an added name no instant takes.
   */
  export function of<Alias extends string = never>(
    context: IAutoMovieMotionHumanActionContext,
    spec: IAutoMovieMotionHumanPhases.ISpec<Alias>,
  ): IAutoMovieMotionHumanPhases<IAutoMovieMotionHumanPhases.Instant | Alias> {
    const wait: number = given("spec.wait", spec.wait ?? 0);
    const hold: number = given("spec.hold", spec.hold ?? 0);
    // The phrase's `strokeStart` opens the approach and its `relax` the
    // release.
    const lengths: readonly IAxis[] = [
      { opening: "strokeStart", axis: "spec.approach", length: spec.approach },
      {
        opening: "relax",
        axis: spec.release === undefined ? "spec.approach" : "spec.release",
        length: spec.release ?? spec.approach,
      },
    ];
    const modifiers: IAutoMovieMotionManner.IModifiers = motionManner(
      context,
      spec.manner,
    );
    const uses: IAutoMovieMotionHumanVariation.IUse[] = [];
    const clock: IAutoMovieMotionClock = timed(
      context,
      lengths,
      (seconds: readonly number[]): IAutoMovieMotionClock => {
        const [approach, release] = seconds as readonly [number, number];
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
          { holds: ["start", "stroke"], fixed: anchored(lengths) },
        );
      },
      uses,
    );
    return read(clock, {
      aliases: [
        ...ALIASES.map(
          (instant: IAutoMovieMotionHumanPhases.Instant): [string, string] => [
            instant,
            INSTANTS[instant],
          ],
        ),
        ...named("spec.names", spec.names ?? {}, clock, INSTANTS),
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
   * hold factor, as {@link of} does; only a `fixed` phase keeps its seconds. A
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
   *   `phases[i].length`), phases of no length at all (axis `phases`), or a
   *   name that repeats an instant (axis `names.<instant>`), or a cycle span
   *   that does not close after it opens (axis `phases[i].length.to`);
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
    const taken: string[] = [];
    const holds: string[] = [];
    const fixed: string[] = [];
    const silent: string[] = [];
    const lengths: IAxis[] = props.phases.map(
      (phase: IAutoMovieMotionHumanPhases.IPhase<Name>, i: number): IAxis => {
        if (RESERVED.includes(phase.name) || taken.includes(phase.name))
          throw new AutoMovieMotionHumanRefusal({
            kind: "parameter",
            axis: `phases[${i}].name`,
            value: phase.name,
            reason: RESERVED.includes(phase.name)
              ? `"${phase.name}" is an instant every clock has`
              : `"${phase.name}" names an earlier phase too`,
            fix: "give each phase its own name other than start and end",
          });
        taken.push(phase.name);
        if (phase.still === true) holds.push(phase.name);
        else if (phase.fixed === true) fixed.push(phase.name);
        if (phase.event === false) silent.push(phase.name);
        return {
          opening: phase.name,
          axis: `phases[${i}].length`,
          length: phase.length,
        };
      },
    );
    const modifiers: IAutoMovieMotionManner.IModifiers = motionManner(
      context,
      props.manner,
    );
    const uses: IAutoMovieMotionHumanVariation.IUse[] = [];
    const clock: IAutoMovieMotionClock = timed(
      context,
      lengths,
      (seconds: readonly number[]): IAutoMovieMotionClock => {
        const phases: IAutoMovieMotionClockPhase[] = lengths.map(
          (axis: IAxis, i: number): IAutoMovieMotionClockPhase => ({
            name: axis.opening,
            seconds: seconds[i]!,
          }),
        );
        if (
          phases.every(
            (p: IAutoMovieMotionClockPhase): boolean => p.seconds === 0,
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
          fixed: [...fixed, ...anchored(lengths)],
        });
      },
      uses,
    );
    return read(clock, {
      aliases: named("names", props.names ?? {}, clock, {}),
      silent,
      uses,
    });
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
    return HUMAN_TIMING_PAUSES[name];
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
   * @param props The value, the span's two ends and the profile.
   * @returns The progress, in [0, 1].
   * @throws {AutoMovieMotionHumanRefusal} `parameter` (axis `to`) when the
   *   span's ends are equal: give the span two different ends.
   */
  export function progress(props: IAutoMovieMotionHumanPhases.IProgress): number {
    if (props.to === props.from)
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "to",
        value: props.to,
        reason: `the span opens and closes at ${props.to}`,
        fix: "give the span two different ends",
      });
    const u: number = Math.min(
      1,
      Math.max(0, (props.value - props.from) / (props.to - props.from)),
    );
    return props.shape === "linear"
      ? u
      : AutoMovieEngineMotionSampling.minimumJerkShare(u);
  }

  /**
   * Read a music clock: its beats, bars, accents and the spans between beats.
   *
   * Give `spans` to `sequence` as phase lengths, or a beat to an instant that ends
   * at that second, so the motion falls on the music. Use it for dancing,
   * conducting, marching and playing.
   *
   * A tempo puts beat `k`, from 0, at `offset + 60 k / bpm`. A cue track reads
   * the first `count` instants named `event` (`beat` when absent) of the cue
   * track named `entity`, at or after the action's start: `exact`, the
   * default, keeps each as it falls, and `regularized` keeps the first and
   * spaces the rest by their mean interval. Beat `k` opens a bar when `k` is a
   * multiple of `meter`, and is accented when its place in the bar, from 1, is
   * one of `accents`. Seconds are from the action's start. Skill and seed
   * change nothing.
   *
   * Modeled on Tone.js `b48d299`, `Tone/core/clock/Transport.ts`: tempo, time
   * signature and position.
   *
   * @param context The occurrence's context.
   * @param props The source, meter, accents and count.
   * @returns The beats.
   * @throws {AutoMovieMotionHumanRefusal} `parameter` on `source.bpm` not
   *   positive: give a positive one; on `count` or `meter` not a whole number
   *   of at least 1: give one; on `accents` outside 1 to `meter`: accent a beat
   *   of the bar; `participant` on `source.entity` whose track publishes no
   *   such event from the start: name one that does; `parameter` on `count`
   *   beyond the track: read fewer.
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
    const beats: readonly number[] = beatSeconds(context, props.source, props.count);
    return {
      beats,
      bars: beats.filter((_: number, k: number): boolean => k % meter === 0),
      accents: beats.filter((_: number, k: number): boolean =>
        accents.includes((k % meter) + 1),
      ),
      spans: beats.slice(1).map((b: number, k: number): number => b - beats[k]!),
    };
  }
}

/*
 * A music clock's beat seconds, from the action's start: a tempo's closed
 * form, or a cue track's instants as they fall or evened to their mean
 * interval, as the dance laws' beat clock reads a locked track (ported from
 * `exercise/internal/prepareDanceBeats.ts`).
 */
function beatSeconds(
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
    return Array.from(
      { length: count },
      (_: unknown, k: number): number => offset + (60 * k) / source.bpm,
    );
  }
  const event: string = source.event ?? "beat";
  const cues: number[] = context
    .cue(source.entity)
    .filter(
      (cue: IAutoMovieScheduleCue): boolean =>
        cue.name === event && cue.seconds >= context.start - 1e-9,
    )
    // A cue rounded just below the start is on the start.
    .map((cue: IAutoMovieScheduleCue): number =>
      Math.max(0, cue.seconds - context.start),
    );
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
  const kept: number[] = cues.slice(0, count);
  if (source.mode !== "regularized" || count < 2) return kept;
  const period: number = (kept[count - 1]! - kept[0]!) / (count - 1);
  return kept.map((_: number, k: number): number => kept[0]! + k * period);
}

/*
 * What the readers add to a clock: each alias with the instant it names, the
 * instants that emit no event, and the variation reads to report.
 */
interface IReadProps {
  aliases: readonly (readonly [string, string])[];
  silent: readonly string[];
  uses: readonly IAutoMovieMotionHumanVariation.IUse[];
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
  // The instant an alias names, or the instant itself.
  function name(instant: Instant): string {
    return (
      props.aliases.find(
        (pair: readonly [string, string]): boolean => pair[0] === instant,
      )?.[1] ?? instant
    );
  }
  function at(instant: Instant): number {
    return clock.at(name(instant));
  }
  return {
    clock,
    duration: clock.duration,
    ...(props.uses.length === 0 ? {} : { uses: props.uses }),
    at,
    share: (from: Instant, to: Instant, seconds: number): number =>
      clock.progress(name(from), name(to), seconds),
    linear: (from: Instant, to: Instant, seconds: number): number =>
      clock.linear(name(from), name(to), seconds),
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
          (pair: readonly [string, string]): IAutoMovieMotionEvent => ({
            name: pair[0],
            share: clock.at(pair[1]) / clock.duration,
          }),
        ),
      ].sort(
        (a: IAutoMovieMotionEvent, b: IAutoMovieMotionEvent): number =>
          a.share - b.share,
      );
    },
    influence: (
      spec: IAutoMovieMotionPhases.IInfluence<Instant>,
    ): IAutoMovieMotionInfluence => influence(at, spec),
    shape: (
      spec: IAutoMovieMotionPhases.IShape<Instant>,
    ): ((seconds: number) => number) => shape(at, spec),
  };
}

/*
 * A scalar keyed at instants: the first value until the first key, the last
 * from the last key, minimum-jerk between consecutive keys, each key's second
 * resolved once; refused with no key or with a key before the one listed
 * before it.
 */
function shape<Instant extends string>(
  at: (instant: Instant) => number,
  spec: IAutoMovieMotionPhases.IShape<Instant>,
): (seconds: number) => number {
  if (spec.keys.length === 0)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "keys",
      value: 0,
      feasible: { kind: "range", minimum: 1, maximum: null, unit: "", whole: true },
      reason: "a shape has no key",
      fix: "give the shape at least one value at an instant",
    });
  const keys: readonly [number, number][] = spec.keys.map(
    (
      key: IAutoMovieMotionPhases.IKey<Instant>,
      i: number,
    ): [number, number] => {
      const seconds: number = at(key.at);
      const before: number | undefined =
        i === 0 ? undefined : at(spec.keys[i - 1]!.at);
      if (before !== undefined && seconds < before)
        throw new AutoMovieMotionHumanRefusal({
          kind: "parameter",
          axis: `keys[${i}].at`,
          value: key.at,
          feasible: {
            kind: "range",
            minimum: before,
            maximum: null,
            unit: "s",
          },
          reason: `"${key.at}" falls at ${seconds} s, before the key listed before it at ${before} s`,
          fix: "list the keys in the order their instants fall",
        });
      return [seconds, key.value];
    },
  );
  // Each key's rate: 0 at the ends, at a turning point, beside a tie or a
  // step, and where the author stops; otherwise the weighted harmonic mean of
  // the two secants (Fritsch and Butland 1984), which keeps every span within
  // its two keys.
  const rates: readonly number[] = keys.map(
    (key: readonly [number, number], i: number): number => {
      if (i === 0 || i === keys.length - 1 || spec.keys[i]!.through === false)
        return 0;
      const [t0, v0] = keys[i - 1]!;
      const [t2, v2] = keys[i + 1]!;
      const h0: number = key[0] - t0;
      const h1: number = t2 - key[0];
      if (!(h0 > 0 && h1 > 0)) return 0;
      const d0: number = (key[1] - v0) / h0;
      const d1: number = (v2 - key[1]) / h1;
      if (!(d0 * d1 > 0)) return 0;
      const w0: number = 2 * h1 + h0;
      const w1: number = h1 + 2 * h0;
      return (w0 + w1) / (w0 / d0 + w1 / d1);
    },
  );
  return (seconds: number): number => {
    // The last key at or before the second; the first when none is.
    let i: number = 0;
    while (i + 1 < keys.length && keys[i + 1]![0] <= seconds) ++i;
    const [from, a] = keys[i]!;
    if (i + 1 === keys.length || seconds <= from) return a;
    const [to, b] = keys[i + 1]!;
    return quintic(a, b, rates[i]!, rates[i + 1]!, to - from, seconds - from);
  };
}

/*
 * The quintic Hermite span from `a` to `b` over `h` seconds with the given
 * rates and no acceleration at either end, at `t` seconds into it; with both
 * rates 0 it is the minimum-jerk profile.
 */
function quintic(
  a: number,
  b: number,
  ra: number,
  rb: number,
  h: number,
  t: number,
): number {
  const u: number = t / h;
  const u3: number = u * u * u;
  const u4: number = u3 * u;
  const u5: number = u4 * u;
  const rise: number = 10 * u3 - 15 * u4 + 6 * u5;
  return (
    a +
    (b - a) * rise +
    h * (ra * (u - 6 * u3 + 8 * u4 - 3 * u5) + rb * (-4 * u3 + 7 * u4 - 3 * u5))
  );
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
  const from: number = at(spec.from);
  const to: number = at(spec.to);
  const window: number = to - from;
  if (window <= 0)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "to",
      value: spec.to,
      feasible: {
        kind: "range",
        minimum: from,
        maximum: null,
        unit: "s",
        open: "minimum",
      },
      reason: `"${spec.to}" falls at ${to} s, not after "${spec.from}" at ${from} s`,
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
  return { from, to, rise, fall, peak };
}

/*
 * The added names as (alias, clock name) pairs, each refused on its axis when
 * it repeats an instant of the clock or another added name.
 */
function named(
  axis: string,
  names: Readonly<Partial<Record<string, string>>>,
  clock: IAutoMovieMotionClock,
  instants: Readonly<Record<string, string>>,
): [string, string][] {
  const taken: string[] = [
    MOTION_CLOCK_START,
    MOTION_CLOCK_END,
    ...clock.instants.map((i: IAutoMovieMotionClockInstant): string => i.name),
    ...Object.keys(instants),
  ];
  return Object.entries(names).map(
    ([instant, alias]: [string, string | undefined]): [string, string] => {
      if (alias === undefined || taken.includes(alias))
        throw new AutoMovieMotionHumanRefusal({
          kind: "parameter",
          axis: `${axis}.${instant}`,
          value: alias,
          reason: `"${alias}" already names an instant`,
          fix: "give each added name a word no instant of the phases takes",
        });
      taken.push(alias);
      return [alias, instants[instant] ?? instant];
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
   * The phase's authored length.
   */
  axis: IAxis;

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
  build: (seconds: readonly number[]) => IAutoMovieMotionClock,
  uses: IAutoMovieMotionHumanVariation.IUse[],
): IAutoMovieMotionClock {
  const anchors: IAnchored[] = lengths.flatMap(
    (axis: IAxis): IAnchored[] => {
      const length: IAutoMovieMotionHumanPhases.Length = axis.length;
      if (typeof length !== "object") return [];
      if (length.type === "cycle") {
        const read: IAutoMovieMotionCycle = cycle(context, axis.axis, length);
        return [
          {
            axis,
            measure: (opening: number): number =>
              span(axis.axis, length, read, context.start + opening),
            check: (): void => {},
          },
        ];
      }
      if (length.type === "at")
        return [
          {
            axis,
            measure: (opening: number): number =>
              Math.max(0, length.seconds - opening),
            check: (opening: number): void => {
              if (length.seconds < opening - 1e-9)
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
                  reason: `the phase is pinned to end at ${length.seconds} s but opens at ${opening} s`,
                  fix: "pin the phase to a second after it opens, or shorten the phases before it",
                });
            },
          },
        ];
      return [];
    },
  );
  // The first build opens every anchored phase at the action's start.
  let seconds: readonly number[] = lengths.map((axis: IAxis): number => {
    const length: IAutoMovieMotionHumanPhases.Length = axis.length;
    return typeof length === "object" &&
      (length.type === "cycle" || length.type === "at")
      ? anchors.find((anchor: IAnchored): boolean => anchor.axis === axis)!
          .measure(0)
      : measured(context, axis.axis, length, uses);
  });
  let clock: IAutoMovieMotionClock = build(seconds);
  for (let pass: number = 0; pass < anchors.length; ++pass) {
    const next: readonly number[] = reopened(anchors, lengths, seconds, clock);
    const changed: boolean = next.some(
      (value: number, i: number): boolean => value !== seconds[i],
    );
    seconds = next;
    if (!changed) break;
    clock = build(seconds);
  }
  for (const anchor of anchors) anchor.check(clock.at(anchor.axis.opening));
  return clock;
}

/*
 * The phases' seconds with each anchored one measured where the clock opens it.
 */
function reopened(
  anchors: readonly IAnchored[],
  lengths: readonly IAxis[],
  seconds: readonly number[],
  clock: IAutoMovieMotionClock,
): readonly number[] {
  return lengths.map(
    (axis: IAxis, i: number): number =>
      anchors
        .find((anchor: IAnchored): boolean => anchor.axis === axis)
        ?.measure(clock.at(axis.opening)) ?? seconds[i]!,
  );
}

/*
 * The phases the manner leaves as they are: a cycle span or a pinned phase,
 * since the cycle or the pin fixes its end. A ranged phase is the performer's
 * own time at their skill, which the manner's tempo scales as it scales an
 * aimed or a free-space movement's.
 */
function anchored(lengths: readonly IAxis[]): string[] {
  return lengths
    .filter(
      (axis: IAxis): boolean =>
        typeof axis.length === "object" &&
        (axis.length.type === "cycle" || axis.length.type === "at"),
    )
    .map((axis: IAxis): string => axis.opening);
}

/*
 * A length's seconds other than an anchored phase's: as given; the
 * performer's time for an aimed or a free-space movement; or a declared range
 * read at the performer's skill. A negative second is refused on its axis,
 * and every range read is added to `uses`.
 */
function measured(
  context: IAutoMovieMotionHumanActionContext,
  axis: string,
  length: Exclude<
    IAutoMovieMotionHumanPhases.Length,
    IAutoMovieMotionPhasesCycleSpan | IAutoMovieMotionPhasesAt
  >,
  uses: IAutoMovieMotionHumanVariation.IUse[],
): number {
  if (typeof length === "number") return given(axis, length);
  if (length.type === "range") {
    const read: IAutoMovieMotionHumanVariation.IQuantified =
      AutoMovieMotionHumanVariation.quantity(context, { range: length.range });
    uses.push(read.use);
    return given(axis, read.value);
  }
  if (length.type === "scaled") return scaled(context, axis, length);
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
  uses.push(...timed.uses);
  return timed.seconds;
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
  if (!(span.to > span.from))
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: `${axis}.to`,
      value: span.to,
      feasible: {
        kind: "range",
        minimum: span.from,
        maximum: null,
        unit: "",
        open: "minimum",
      },
      reason: `the span closes at share ${span.to}, not after it opens at ${span.from}`,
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
 * `from` at or after that second, reaches `to`. The cycle's unwrapped turns
 * (completed cycles plus phase) are inverted by Newton steps on its period,
 * exact at once for a constant period.
 */
function span(
  axis: string,
  spec: IAutoMovieMotionPhasesCycleSpan,
  read: IAutoMovieMotionCycle,
  opening: number,
): number {
  // The cycles turned by a second: completed cycles plus the phase.
  function turns(seconds: number): number {
    return read.count(seconds) + read.phase(seconds);
  }
  const start: number = turns(opening);
  const target: number = Math.ceil(start - spec.from - 1e-9) + spec.to;
  let seconds: number = opening;
  for (let i: number = 0; i < NEWTON; ++i) {
    const left: number = target - turns(seconds);
    if (Math.abs(left) <= 1e-12) break;
    seconds += left * read.period(seconds);
  }
  if (!Number.isFinite(seconds))
    throw new AutoMovieMotionHumanRefusal({
      kind: "participant",
      axis,
      value: spec,
      reason: `the cycle "${spec.cycle}" of "${spec.entity}" stops before reaching share ${spec.to}`,
      fix: "give the phase in seconds, or end it within the cycle's turning",
    });
  return seconds - opening;
}

/*
 * A length scaled to the performer's size by dynamic similarity,
 * `seconds sqrt(measure / reference)` (Alexander 1984, Froude scaling), the
 * leg's length being its thigh and shank, hip joint to ankle.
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
  const measure: IAutoMovieBodyMeasure = context.body.measure;
  const size: number =
    length.by === "legLength"
      ? measure.thigh + measure.shank
      : measure[length.by];
  return given(
    `${axis}.seconds`,
    length.seconds * Math.sqrt(size / length.reference),
  );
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
const INSTANTS: Readonly<Record<IAutoMovieMotionHumanPhases.Instant, string>> =
  {
    start: MOTION_CLOCK_START,
    approach: "strokeStart",
    contact: "stroke",
    release: "strokeEnd",
    end: MOTION_CLOCK_END,
  };

/*
 * The reach instants named as events beside the phrase's own.
 */
const ALIASES: readonly IAutoMovieMotionHumanPhases.Instant[] = [
  "approach",
  "contact",
  "release",
];

/*
 * The instants every clock has, which no phase or name may take.
 */
const RESERVED: readonly string[] = [MOTION_CLOCK_START, MOTION_CLOCK_END];

/*
 * An influence ramp's default share of its window.
 */
const RAMP: number = 0.1;

/*
 * The most Newton steps a cycle span's inversion takes; a constant period
 * needs one.
 */
const NEWTON: number = 16;
