import { AutoMovieEngineMotionSampling } from "@automovie/engine";
import type {
  IAutoMovieMotionClock,
  IAutoMovieMotionClockInstant,
  IAutoMovieMotionClockPhase,
  IAutoMovieMotionCycle,
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionInfluence,
  IAutoMovieMotionManner,
  IAutoMovieMotionPhases,
} from "@automovie/interface";

import { motionClock } from "../compose/internal/motionClock";
import { motionHumanTiming } from "../compose/internal/motionHumanTiming";
import { motionManner } from "../compose/internal/motionManner";
import { AutoMovieMotionHumanRefusal } from "../law/AutoMovieMotionHumanRefusal";

/**
 * Lays out the phases of a person's action on one action clock, at the
 * performer's manner.
 *
 * The phases of one reach (`of`) are the clock's own phrase: a wait, then the
 * approach to the contact, a hold on it and the release back. Named phases
 * (`sequence`) lay out an action whose shape is not a single reach. Every
 * moving channel of a law reads its progress from the same phases,
 * so the arm, the fingers and a held prop move on the same instants, and a
 * partner or an interrupt reads the same names.
 *
 * A length may be seconds, an aimed movement (`IAutoMovieMotionHumanPhases.IAimed`),
 * timed by Fitts's law as the arm planner's travel bound reads it, or a
 * movement in free space (`IAutoMovieMotionHumanPhases.ITransport`). The
 * performer's manner then varies each moving phase by skill and seed, keeps
 * the still and fixed phases as given, and never makes an aimed or transported
 * phase shorter than its own time. A cycle span of an entity's published cycle
 * (`IAutoMovieMotionPhases.ICycleSpan`) locks its phase to that cycle and is
 * never varied. Progress between two instants, and an influence's ramps, are
 * minimum-jerk (Flash and Hogan 1985).
 */
export namespace AutoMovieMotionHumanPhases {
  /**
   * Lays out one reach to a contact and back on one clock: an optional wait,
   * the approach, a hold and the release.
   *
   * The release takes the approach's length when absent; the wait and the
   * hold are none when absent. The instants are the clock phrase's
   * (`approach` = `strokeStart`, `contact` = `stroke`, `release` =
   * `strokeEnd`), so a partner or an interrupt may name either, and each of
   * `names` is one more name for its instant.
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
   *   read, or whose cycle stops first (axis `spec.<phase>`).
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
    const clock: IAutoMovieMotionClock = timed(
      context,
      lengths,
      (seconds: ReadonlyMap<string, number>): IAutoMovieMotionClock => {
        const approach: number = seconds.get("strokeStart")!;
        const release: number = seconds.get("relax")!;
        if (wait + approach + hold + release === 0)
          throw new AutoMovieMotionHumanRefusal({
            kind: "parameter",
            axis: "spec",
            value: spec,
            reason: "the phases have no length at all",
            fix: "give the approach a positive length in seconds or as a timed movement",
          });
        return motionManner.time(
          motionClock.phrase({
            prepare: wait,
            attack: approach,
            follow: hold,
            retract: release,
          }),
          modifiers,
          { holds: ["start", "stroke"], ...spans(lengths, seconds) },
        );
      },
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
    });
  }

  /**
   * Lays out named phases in order on one clock, for an action whose shape is
   * not a single reach (a climb's rungs, a throw's wind-up, stride and
   * release).
   *
   * Each phase's name is an instant at its opening second, `start` opens the
   * first and `end` closes the last, so the instants are the running sum of
   * the lengths. The manner varies the moving phases as {@link of} does and
   * never makes a timed phase shorter than its own time; a `still` or `fixed`
   * phase keeps its length. A phase with `event: false` is an instant but no
   * event, and each of `names` is one more name for its instant.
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
   *   read, or whose cycle stops first (axis `phases[i].length`).
   */
  export function sequence<
    Name extends string,
    Alias extends string = never,
  >(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanPhases.ISequence<Name, Alias>,
  ): IAutoMovieMotionHumanPhases<Name | "start" | "end" | Alias> {
    const taken: Set<string> = new Set<string>();
    const holds: string[] = [];
    const fixed: string[] = [];
    const silent: string[] = [];
    const lengths: IAxis[] = props.phases.map(
      (phase: IAutoMovieMotionHumanPhases.IPhase<Name>, i: number): IAxis => {
        if (RESERVED.includes(phase.name) || taken.has(phase.name))
          throw new AutoMovieMotionHumanRefusal({
            kind: "parameter",
            axis: `phases[${i}].name`,
            value: phase.name,
            reason: RESERVED.includes(phase.name)
              ? `"${phase.name}" is an instant every clock has`
              : `"${phase.name}" names an earlier phase too`,
            fix: "give each phase its own name other than start and end",
          });
        taken.add(phase.name);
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
    const clock: IAutoMovieMotionClock = timed(
      context,
      lengths,
      (seconds: ReadonlyMap<string, number>): IAutoMovieMotionClock => {
        const phases: IAutoMovieMotionClockPhase[] = lengths.map(
          (axis: IAxis): IAutoMovieMotionClockPhase => ({
            name: axis.opening,
            seconds: seconds.get(axis.opening)!,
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
        const timing: Required<
          Pick<IAutoMovieMotionManner.ISpans, "fixed" | "least">
        > = spans(lengths, seconds);
        return motionManner.time(motionClock.sequence(phases), modifiers, {
          holds,
          fixed: [...fixed, ...timing.fixed],
          least: timing.least,
        });
      },
    );
    return read(clock, {
      aliases: named("names", props.names ?? {}, clock, {}),
      silent,
    });
  }
}

/*
 * The phases' readers on a clock: each instant by its own name or an alias
 * for it, the clock's events less the silent ones, with an event for each
 * alias at its instant's share, and the influence over two instants.
 */
function read<Instant extends string>(
  clock: IAutoMovieMotionClock,
  props: {
    aliases: readonly (readonly [string, string])[];
    silent: readonly string[];
  },
): IAutoMovieMotionHumanPhases<Instant> {
  const aliases: Map<string, string> = new Map<string, string>(
    props.aliases.map(
      (pair: readonly [string, string]): [string, string] => [pair[0], pair[1]],
    ),
  );
  const name = (instant: Instant): string => aliases.get(instant) ?? instant;
  const at = (instant: Instant): number => clock.at(name(instant));
  return {
    clock,
    duration: clock.duration,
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
  return (seconds: number): number => {
    // The last key at or before the second; the first when none is.
    let i: number = 0;
    while (i + 1 < keys.length && keys[i + 1]![0] <= seconds) ++i;
    const [from, a] = keys[i]!;
    if (i + 1 === keys.length || seconds <= from) return a;
    const [to, b] = keys[i + 1]!;
    return (
      a +
      (b - a) *
        AutoMovieEngineMotionSampling.minimumJerkShare(
          (seconds - from) / (to - from),
        )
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
  const taken: Set<string> = new Set<string>([
    motionClock.START,
    motionClock.END,
    ...clock.instants.map((i: IAutoMovieMotionClockInstant): string => i.name),
    ...Object.keys(instants),
  ]);
  return Object.entries(names).map(
    ([instant, alias]: [string, string | undefined]): [string, string] => {
      if (alias === undefined || taken.has(alias))
        throw new AutoMovieMotionHumanRefusal({
          kind: "parameter",
          axis: `${axis}.${instant}`,
          value: alias,
          reason: `"${alias}" already names an instant`,
          fix: "give each added name a word no instant of the phases takes",
        });
      taken.add(alias);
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
 * A cycle span of a phase and the cycle it reads.
 */
interface ICycled {
  /*
   * The phase's authored length.
   */
  axis: IAxis;

  /*
   * The span.
   */
  spec: IAutoMovieMotionPhases.ICycleSpan;

  /*
   * The cycle the span reads.
   */
  read: IAutoMovieMotionCycle;
}

/*
 * A clock built from the phases' seconds, its cycle spans read where their
 * phases open on it. A span depends only on the phases before it, so the
 * clock is rebuilt with every span read on the clock before until no span
 * changes, at most once per span beyond the first build.
 */
function timed(
  context: IAutoMovieMotionHumanActionContext,
  lengths: readonly IAxis[],
  build: (seconds: ReadonlyMap<string, number>) => IAutoMovieMotionClock,
): IAutoMovieMotionClock {
  const cycles: ICycled[] = lengths.flatMap((axis: IAxis): ICycled[] =>
    typeof axis.length === "object" && axis.length.type === "cycle"
      ? [
          {
            axis,
            spec: axis.length,
            read: cycle(context, axis.axis, axis.length),
          },
        ]
      : [],
  );
  const seconds: Map<string, number> = new Map<string, number>(
    lengths.map((axis: IAxis): [string, number] => [
      axis.opening,
      typeof axis.length === "object" && axis.length.type === "cycle"
        ? 0
        : measured(axis.axis, axis.length),
    ]),
  );
  // The first build opens every span at the action's start.
  for (const cycled of cycles)
    seconds.set(cycled.axis.opening, span(cycled, context.start));
  let clock: IAutoMovieMotionClock = build(seconds);
  for (let pass: number = 0; pass < cycles.length; ++pass) {
    let changed: boolean = false;
    for (const cycled of cycles) {
      const opening: string = cycled.axis.opening;
      const next: number = span(cycled, context.start + clock.at(opening));
      if (next !== seconds.get(opening)) changed = true;
      seconds.set(opening, next);
    }
    if (!changed) break;
    clock = build(seconds);
  }
  return clock;
}

/*
 * The manner's spans of the phases: a cycle span fixed, since the cycle and
 * not the performer times it, and a timed movement bounded below by its own
 * time.
 */
function spans(
  lengths: readonly IAxis[],
  seconds: ReadonlyMap<string, number>,
): Required<Pick<IAutoMovieMotionManner.ISpans, "fixed" | "least">> {
  const fixed: string[] = [];
  const least: Record<string, number> = {};
  for (const axis of lengths)
    if (typeof axis.length === "object")
      if (axis.length.type === "cycle") fixed.push(axis.opening);
      else least[axis.opening] = seconds.get(axis.opening)!;
  return { fixed, least };
}

/*
 * A length's seconds other than a cycle span's: as given, or the time of a
 * timed movement; a negative second is refused on its axis.
 */
function measured(
  axis: string,
  length: Exclude<
    IAutoMovieMotionHumanPhases.Length,
    IAutoMovieMotionPhases.ICycleSpan
  >,
): number {
  if (typeof length === "number") return given(axis, length);
  if (length.type === "aimed")
    return motionHumanTiming.aimed(length.reach, length.target);
  return motionHumanTiming.transport(length.reach);
}

/*
 * The cycle a span reads, refused as `participant` when the context reads no
 * entity or the entity publishes no such cycle, and its shares refused when
 * the span does not close after it opens.
 */
function cycle(
  context: IAutoMovieMotionHumanActionContext,
  axis: string,
  span: IAutoMovieMotionPhases.ICycleSpan,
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
function span(cycled: ICycled, opening: number): number {
  const { axis, spec, read } = cycled;
  const turns: (seconds: number) => number = (seconds: number): number =>
    read.count(seconds) + read.phase(seconds);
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
      axis: axis.axis,
      value: spec,
      reason: `the cycle "${spec.cycle}" of "${spec.entity}" stops before reaching share ${spec.to}`,
      fix: "give the phase in seconds, or end it within the cycle's turning",
    });
  return seconds - opening;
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
    start: motionClock.START,
    approach: "strokeStart",
    contact: "stroke",
    release: "strokeEnd",
    end: motionClock.END,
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
const RESERVED: readonly string[] = [motionClock.START, motionClock.END];

/*
 * An influence ramp's default share of its window.
 */
const RAMP: number = 0.1;

/*
 * The most Newton steps a cycle span's inversion takes; a constant period
 * needs one.
 */
const NEWTON: number = 16;
