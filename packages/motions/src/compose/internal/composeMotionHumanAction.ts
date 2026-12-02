import { AutoMovieEngineMotionStack } from "@automovie/engine";
import type {
  AutoMovieMotionHumanChannel,
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanComposeAutoMovieMotionHumanAction,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanEvaluation,
  IAutoMovieMotionHumanFollow,
  IAutoMovieMotionHumanModifier,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrimitive,
  IAutoMovieMotionHumanPrimitiveReadChannels,
  IAutoMovieMotionHumanPrimitiveReads,
  IAutoMovieMotionWeaponContact,
  IAutoMovieMotionWeaponPath,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { prepareMixHumanPosture } from "../../posture/internal/mixHumanPosture";
import { HUMAN_CHANNEL_ORDER } from "./HUMAN_CHANNEL_ORDER";
import { prepareHumanChannelMerge } from "./prepareHumanChannelMerge";
import { humanContactShare } from "./humanContactShare";

/*
 * An action composed of part primitives over a base.
 *
 * The base is the posture every unclaimed channel keeps (standing, a fighting
 * stance, seated, walking). The clock gives the duration and the events. At a
 * second, the base's posture is taken and every primitive whose window holds
 * that second writes its channels onto it, in
 * HUMAN_CHANNEL_ORDER, so an arm reads the trunk the
 * action already placed. The plan's contact windows and weapons are the base's
 * followed by the primitives', and its `channels` are the channels some
 * primitive claims, in that order; where none claims the root, the trunk or a
 * leg, the base's legs-still or still window is the plan's `legsStill`. Each
 * primitive is also given the posture so far at any second of the action
 * (`IAutoMovieMotionHumanPrimitive.write`'s `before`): the base and the
 * primitives before it, so a movement planned once over its span (an arm's
 * trajectory) reads the very postures it will be written on, and its plan is a
 * constant of the action. That plan is made here, when the action is composed
 * (`IAutoMovieMotionHumanPrimitive.prepare`, in writing order), so no posture
 * read plans and a plan that cannot be made refuses the action; what a
 * primitive reads of other performers is solved once the performance is placed
 * (`IAutoMovieMotionHumanPrimitive.ready`, called by the plan's `prepare`).
 * Completed posture prefixes of one evaluation's second are shared by its
 * writers within that one call. A reader retained by a
 * primitive uses the scope active when it is called, never the scope in which
 * it was given to that primitive. A posture or prefix reader may demand only
 * named channels. The composer follows active writers' declared input
 * dependencies backward and leaves unrelated writers unevaluated; omitted
 * dependencies require all channels.
 * Parameter props: The base, the clock and the primitives.
 * Returns: The plan.
 * When the base and the clock differ in duration, a primitive
 * claims no channel, a primitive's window is reversed or leaves the clock, or
 * two primitives claim one channel over overlapping windows; and whatever a
 * primitive's plan refuses with (a planned arm's `AutoMovieMotionHumanRefusal`).
 */
export function composeMotionHumanAction(
  props: IAutoMovieMotionHumanComposeAutoMovieMotionHumanAction.IProps,
): IAutoMovieMotionHumanActionPlan {
  const duration: number = props.clock.end;
  if (Math.abs(props.base.end - duration) > 1e-6)
    throw new Error("A composed action's base lasts as long as its clock");
  const lean: IAutoMovieMotionHumanModifier | undefined = props.lean;
  const claims: readonly IClaim[] = props.primitives
    .map((primitive: IAutoMovieMotionHumanPrimitive, place: number): IClaim => {
      const claim: number = maskOf(primitive.channels);
      // The lean is prepared before the arm writers and the primitives that
      // need their posed results. Those dependent primitives follow the arm
      // writers.
      const follows: boolean =
        primitive.afterArms === true || (claim & ARMS) !== 0;
      const channel: number =
        claim === 0 ? Infinity : 31 - Math.clz32(claim & -claim);
      return {
        primitive,
        place,
        claim,
        follows,
        rank:
          (primitive.afterArms === true
            ? 2 * HUMAN_CHANNEL_ORDER.length
            : lean !== undefined && follows
              ? HUMAN_CHANNEL_ORDER.length
              : 0) + channel,
      };
    })
    .sort(
      (a: IClaim, b: IClaim): number =>
        a.rank - b.rank ||
        a.primitive.start - b.primitive.start ||
        a.place - b.place,
    );
  const primitives: readonly IAutoMovieMotionHumanPrimitive[] = claims.map(
    ({ primitive }: IClaim): IAutoMovieMotionHumanPrimitive => primitive,
  );
  // The lean applies to the prefix before arm-dependent primitives.
  const boundary: number =
    lean === undefined
      ? claims.length
      : claims.filter(({ follows }: IClaim): boolean => !follows).length;
  for (const p of primitives) {
    if (p.channels.length === 0)
      throw new Error("A primitive claims at least one channel");
    if (p.start < -1e-9 || p.end < p.start || p.end > duration + 1e-9)
      throw new Error(
        `A primitive on ${p.channels.join(", ")} has a window outside its action`,
      );
  }
  claims.forEach(({ primitive: a, claim }: IClaim, i: number): void => {
    for (const { primitive: b, claim: other } of claims.slice(i + 1))
      if (
        (claim & other) !== 0 &&
        Math.min(a.end, b.end) - Math.max(a.start, b.start) > 1e-9
      ) {
        const shared: AutoMovieMotionHumanChannel = a.channels.find(
          (c: AutoMovieMotionHumanChannel): boolean => (bitOf(c) & other) !== 0,
        )!;
        throw new AutoMovieMotionHumanRefusal({
          kind: "channel",
          axis: "channel",
          value: shared,
          reason: `Two primitives claim the ${shared} channel at the same time`,
          fix: "give one of the two movements another body part or another time",
        });
      }
  });
  const contacts: IAutoMovieMotionHumanContactWindow[] = [
    ...props.base.contacts,
    ...primitives.flatMap(
      (
        p: IAutoMovieMotionHumanPrimitive,
      ): readonly IAutoMovieMotionHumanContactWindow[] => p.contacts ?? [],
    ),
  ];
  const weapons: IAutoMovieMotionWeaponPath[] = [
    ...(props.base.weapons ?? []),
    ...primitives.flatMap(
      (
        p: IAutoMovieMotionHumanPrimitive,
      ): readonly IAutoMovieMotionWeaponPath[] => p.weapons ?? [],
    ),
  ];
  const base: IAutoMovieMotionHumanActionPlan = props.base;

  /*
   * The completed demanded prefixes of one evaluation's second, shared by its
   * writers within that one call.
   */
  interface Evaluation {
    /*
     * The explicit context the plan's posture was called with, which every
     * primitive's write of this evaluation receives.
     */
    evaluation?: IAutoMovieMotionHumanEvaluation;

    /*
     * The first clamped second this evaluation read; absent until one is.
     */
    time: number | undefined;

    /*
     * That second's completed prefixes.
     */
    first: Prefixes | undefined;
  }

  /*
   * One second's completed prefixes: how many primitives each holds, then the
   * mask of the channels asked of it; and the leaned prefix beneath the arms.
   */
  interface Prefixes {
    completed: IAutoMovieMotionHumanPosture[][];
    leaned?: IAutoMovieMotionHumanPosture;
  }

  /*
   * Fixed-claim posture merge retained by each primitive's plan.
   */
  type Merger = (
    base: IAutoMovieMotionHumanPosture,
    written: IAutoMovieMotionHumanPosture,
  ) => IAutoMovieMotionHumanPosture;

  /*
   * Genuine direct ROM metadata borrowed with the same synchronous query.
   */
  type Projection = IAutoMovieMotionHumanPosture.Projection | undefined;

  /*
   * A prefix of the composition at a clamped second, on an evaluation and for
   * the mask of the channels asked of it.
   */
  type Prefix = (
    t: number,
    current: Evaluation,
    demand: number,
  ) => IAutoMovieMotionHumanPosture;

  /*
   * A primitive as the composition writes it, with the reader of the posture
   * before it and the channels it writes: its claimed ones and the hands it
   * plays (`IAutoMovieMotionHumanPrimitive.plays`), taken from its write as the
   * claimed ones are.
   */
  interface IWriter {
    primitive: IAutoMovieMotionHumanPrimitive;
    before: IAutoMovieMotionHumanPrimitive.Reader;
    mask: number;
  }

  /*
   * Primitives written in order, and the prefix that holds them all.
   */
  interface IChain {
    writers: readonly IWriter[];
    prefix: Prefix;
  }

  // A retained reader selects its scope when called: a follower may keep
  // it after the evaluation in which it first received it has ended.
  let scope: Evaluation | undefined;
  let projection: Projection = undefined;

  // Each prefix writes one primitive on the prefix before it; the lean stands
  // on the prefix of the primitives that write no arm, which its reader reads
  // unleaned.
  const under: IChain = prepareChain(
    prepareRemembered(0, readBase),
    claims.slice(0, boundary),
    0,
  );
  const beneath: IAutoMovieMotionHumanPrimitive.Reader = prepareReader(
    under.prefix,
  );
  const over: IChain = prepareChain(
    lean === undefined
      ? under.prefix
      : prepareLeaned(lean, under.prefix, beneath),
    claims.slice(boundary),
    boundary,
  );
  const writers: readonly IWriter[] = [...under.writers, ...over.writers];

  // What is planned once over a span is planned now, in the order the
  // primitives write, each on the posture so far before it; the lean is
  // planned once the primitives beneath it are. Each preparation reader
  // query owns its scope, so a long refinement does not retain every
  // intermediate prefix after the planner has consumed that query.
  for (const { primitive, before } of under.writers)
    primitive.prepare?.(before);
  lean?.prepare?.({ before: beneath });
  for (const { primitive, before } of over.writers) primitive.prepare?.(before);

  // Primitives that move only the head, the arms and the hands leave the
  // root, the trunk and the legs as the base keeps them: still wherever the
  // base keeps its legs still or holds still altogether.
  const legsStill: readonly [number, number] | undefined = claims.some(
    ({ claim }: IClaim): boolean => (claim & LEGGED) !== 0,
  )
    ? undefined
    : (base.legsStill ?? base.still);
  // The channels whose writer follows another performer live, each over its
  // window: the base's and the primitives' (`IAutoMovieMotionHumanPrimitive.follows`).
  const follows: IAutoMovieMotionHumanFollow[] = [
    ...(base.follows ?? []),
    ...primitives.flatMap(
      (p: IAutoMovieMotionHumanPrimitive): IAutoMovieMotionHumanFollow[] =>
        p.follows === true
          ? p.channels.map(
              (
                channel: AutoMovieMotionHumanChannel,
              ): IAutoMovieMotionHumanFollow => ({
                channel,
                start: p.start,
                end: p.end,
              }),
            )
          : [],
    ),
  ];
  const events: IAutoMovieMotionEvent[] = props.clock.events();
  // The contact is one of the plan's events, named (`motionHumanContact`).
  if (props.contact !== undefined)
    humanContactShare({ contact: props.contact, events });
  const plan: IAutoMovieMotionHumanActionPlan = {
    end: duration,
    events,
    contacts,
    ...(follows.length === 0 ? {} : { follows }),
    ...(legsStill === undefined ? {} : { legsStill }),
    channels: channelsOf(
      writers.reduce(
        (sum: number, { mask }: IWriter): number => sum | mask,
        lean === undefined ? 0 : maskOf(lean.channels),
      ),
    ),
    ...(props.contact === undefined ? {} : { contact: props.contact }),
    ...(base.holds === undefined ? {} : { holds: base.holds }),
    // Solved once the performance is placed: the base's own solution, then
    // each primitive's on the posture so far (`IAutoMovieMotionHumanPrimitive.ready`).
    ...(base.prepare === undefined && !primitives.some(readies)
      ? {}
      : {
          prepare: (): void => {
            base.prepare?.();
            for (const { primitive, before } of writers)
              primitive.ready?.(before);
          },
        }),
    ...(weapons.length === 0 ? {} : { weapons }),
    ...(base.stop === undefined
      ? {}
      : {
          stop: (events: readonly IAutoMovieMotionWeaponContact[]): void =>
            base.stop!(events),
        }),
    posture,
  };
  return plan;

  function posture(
    t: number,
    channels?: readonly AutoMovieMotionHumanChannel[],
    projector?: Projection,
    evaluation?: IAutoMovieMotionHumanEvaluation,
  ): IAutoMovieMotionHumanPosture {
    const demand: number = channels === undefined ? ALL : maskOf(channels);
    return evaluate(
      (current: Evaluation): IAutoMovieMotionHumanPosture =>
        over.prefix(clamped(t), current, demand),
      projector,
      evaluation,
    );
  }

  /*
   * A second of the action, the nearest end outside it.
   */
  function clamped(t: number): number {
    return Math.min(duration, Math.max(0, t));
  }

  /*
   * A prefix's reader: in the active scope, or in its own where none is active
   * or another projector is lent.
   */
  function prepareReader(
    prefix: Prefix,
  ): IAutoMovieMotionHumanPrimitive.Reader {
    return (
      t: number,
      channels?: readonly AutoMovieMotionHumanChannel[],
      projector?: Projection,
    ): IAutoMovieMotionHumanPosture => {
      const demand: number = channels === undefined ? ALL : maskOf(channels);
      return scope === undefined ||
        (projector !== undefined && projector !== projection)
        ? evaluate(
            (current: Evaluation): IAutoMovieMotionHumanPosture =>
              prefix(clamped(t), current, demand),
            projector ?? projection,
          )
        : prefix(clamped(t), scope, demand);
    };
  }

  /*
   * Run with a fresh scope, restoring an enclosing evaluation even if this one
   * throws.
   */
  function evaluate<T>(
    run: (current: Evaluation) => T,
    projector?: Projection,
    evaluation?: IAutoMovieMotionHumanEvaluation,
  ): T {
    const previous: Evaluation | undefined = scope;
    const previousProjection: Projection = projection;
    const current: Evaluation = {
      time: undefined,
      first: undefined,
      ...(evaluation === undefined ? {} : { evaluation }),
    };
    scope = current;
    projection = projector;
    try {
      return run(current);
    } finally {
      scope = previous;
      projection = previousProjection;
    }
  }

  /*
   * A second's completed prefixes on an evaluation. One evaluation reads one
   * second, whose prefixes stand in the scope itself and are shared by its
   * writers; a primitive that reads its prefix at another second reads that
   * second's prefixes afresh.
   */
  function prefixesAt(t: number, current: Evaluation): Prefixes {
    if (current.first === undefined) {
      current.time = t;
      current.first = { completed: [] };
      return current.first;
    }
    return current.time === t ? current.first : { completed: [] };
  }

  /*
   * A prefix completed once for a second and a demand of an evaluation; a
   * failed read publishes no result.
   */
  function prepareRemembered(index: number, read: Prefix): Prefix {
    return (
      t: number,
      current: Evaluation,
      demand: number,
    ): IAutoMovieMotionHumanPosture => {
      const prefixes: Prefixes = prefixesAt(t, current);
      const completed: IAutoMovieMotionHumanPosture[] =
        prefixes.completed[index] ?? [];
      prefixes.completed[index] = completed;
      const known: IAutoMovieMotionHumanPosture | undefined =
        completed[demand] ?? completed[ALL];
      if (known !== undefined) return known;
      const result: IAutoMovieMotionHumanPosture = read(t, current, demand);
      completed[demand] = result;
      return result;
    };
  }

  /*
   * The base's own posture, the prefix that holds no primitive.
   */
  function readBase(
    t: number,
    _current: Evaluation,
    demand: number,
  ): IAutoMovieMotionHumanPosture {
    return base.posture(
      t,
      demand === ALL ? undefined : channelsOf(demand),
      projection,
    );
  }

  /*
   * The prefixes of primitives in order on the prefix beneath them, the first of
   * them standing at a place of the composition.
   */
  function prepareChain(
    beneath: Prefix,
    stage: readonly IClaim[],
    first: number,
  ): IChain {
    let prefix: Prefix = beneath;
    const written: readonly IWriter[] = stage.map(
      ({ primitive }: IClaim, i: number): IWriter => {
        const channels: readonly AutoMovieMotionHumanChannel[] =
          primitive.plays === undefined
            ? primitive.channels
            : [...primitive.channels, ...primitive.plays];
        const writer: IWriter = {
          primitive,
          before: prepareReader(prefix),
          mask: maskOf(channels),
        };
        prefix = prepareRemembered(
          first + i + 1,
          prepareWritten(prefix, writer, prepareHumanChannelMerge(channels)),
        );
        return writer;
      },
    );
    return { writers: written, prefix };
  }

  /*
   * One primitive written on the prefix before it, where it contributes to the
   * demand. A write may replace a channel without reading it; only its declared
   * prerequisites propagate backward.
   */
  function prepareWritten(
    read: Prefix,
    { primitive, before, mask }: IWriter,
    merge: Merger,
  ): Prefix {
    const holds: (t: number) => boolean = prepareHolds(primitive, duration);
    const reads: (t: number) => number = prepareReads(primitive.reads);
    const { start: start, end: end }: IAutoMovieMotionHumanPrimitive = primitive;
    return (
      t: number,
      current: Evaluation,
      demand: number,
    ): IAutoMovieMotionHumanPosture => {
      if ((mask & demand) === 0 || !holds(t)) return read(t, current, demand);
      const own: number = Math.min(end, Math.max(start, t));
      const posture: IAutoMovieMotionHumanPosture = read(
        t,
        current,
        (demand & ~mask) | reads(own),
      );
      return merge(
        posture,
        primitive.write(posture, own, before, projection, current.evaluation),
      );
    };
  }

  /*
   * The prefix beneath the arms, leaned where the lean weighs the second: the
   * lean reads and writes the whole posture, and merges its own channels by its
   * weight.
   */
  function prepareLeaned(
    modifier: IAutoMovieMotionHumanModifier,
    read: Prefix,
    before: IAutoMovieMotionHumanPrimitive.Reader,
  ): Prefix {
    const weightAt: (t: number) => number =
      AutoMovieEngineMotionStack.prepareWeight(modifier.influence);
    const merge: Merger = prepareHumanChannelMerge(modifier.channels);
    return (
      t: number,
      current: Evaluation,
      demand: number,
    ): IAutoMovieMotionHumanPosture => {
      const prefixes: Prefixes = prefixesAt(t, current);
      const weight: number = weightAt(t);
      if (!(weight > 0)) return read(t, current, demand);
      if (prefixes.leaned !== undefined) return prefixes.leaned;
      const posture: IAutoMovieMotionHumanPosture = read(t, current, ALL);
      const written: IAutoMovieMotionHumanPosture = modifier.write({
        posture,
        time: t,
        before,
        ...(current.evaluation === undefined
          ? {}
          : { evaluation: current.evaluation }),
      });
      const leaned: IAutoMovieMotionHumanPosture = merge(
        posture,
        prepareMixHumanPosture(posture, written)(weight),
      );
      prefixes.leaned = leaned;
      return leaned;
    };
  }
}

/*
 * A primitive as the composition orders it: its place in the list, the mask of
 * its claimed channels, whether it follows the lean, and its rank.
 */
interface IClaim {
  primitive: IAutoMovieMotionHumanPrimitive;
  place: number;
  claim: number;
  follows: boolean;
  rank: number;
}

/*
 * Whether a primitive's window holds a second of an action: a window within
 * rounding of an end of its action is laid on that end, the last instant of the
 * action belongs to the windows that end with it, and a window of no length is
 * its instant.
 */
function prepareHolds(
  window: Pick<IAutoMovieMotionHumanPrimitive, "start" | "end">,
  duration: number,
): (t: number) => boolean {
  const start: number = window.start <= 1e-9 ? 0 : window.start;
  const end: number = window.end;
  if (end >= duration - 1e-9) return (t: number): boolean => start <= t;
  if (end <= start) return (t: number): boolean => t === start;
  return (t: number): boolean => start <= t && t < end;
}

/*
 * The channel mask a primitive reads at a second of its window.
 */
function prepareReads(
  source: IAutoMovieMotionHumanPrimitive.IReadInput | undefined,
): (t: number) => number {
  if (source === undefined) return (): number => ALL;
  const reads: IAutoMovieMotionHumanPrimitiveReads = readDependency(source);
  if (reads.type === "sampled") {
    const sample: IAutoMovieMotionHumanPrimitiveReadChannels = reads.sample;
    return (t: number): number => maskOf(sample(t));
  }
  const fixed: number = maskOf(reads.channels);
  return (): number => fixed;
}

/*
 * The mask of channels: nine owned channels fit in one integer, each on the bit
 * of its place in HUMAN_CHANNEL_ORDER.
 */
function maskOf(channels: readonly AutoMovieMotionHumanChannel[]): number {
  let result: number = 0;
  for (const channel of channels) result |= bitOf(channel);
  return result;
}

/*
 * A channel's bit.
 */
function bitOf(channel: AutoMovieMotionHumanChannel): number {
  switch (channel) {
    case "root":
      return 1 << 0;
    case "trunk":
      return 1 << 1;
    case "head":
      return 1 << 2;
    case "leftLeg":
      return 1 << 3;
    case "rightLeg":
      return 1 << 4;
    case "leftHand":
      return 1 << 5;
    case "rightHand":
      return 1 << 6;
    case "leftArm":
      return 1 << 7;
    case "rightArm":
      return 1 << 8;
  }
}

/*
 * The channels of a mask, in their order.
 */
function channelsOf(mask: number): AutoMovieMotionHumanChannel[] {
  return HUMAN_CHANNEL_ORDER.filter(
    (_: AutoMovieMotionHumanChannel, place: number): boolean =>
      (mask & (1 << place)) !== 0,
  );
}

/*
 * The mask of every channel.
 */
const ALL: number = (1 << HUMAN_CHANNEL_ORDER.length) - 1;

/*
 * The mask of the arms.
 */
const ARMS: number = maskOf(["leftArm", "rightArm"]);

/*
 * The tagged reads of a primitive. A bare reader and a bare channel list are
 * the shorthands the declared union keeps; a sampled reader is never polled
 * here, and a fixed list is reduced to a mask once.
 */
function readDependency(
  input: IAutoMovieMotionHumanPrimitive.IReadInput,
): IAutoMovieMotionHumanPrimitiveReads {
  if (typeof input === "function") return { type: "sampled", sample: input };
  return "type" in input ? input : { type: "fixed", channels: input };
}

/*
 * Whether a primitive solves what it reads of other performers once placed.
 */
function readies(p: IAutoMovieMotionHumanPrimitive): boolean {
  return p.ready !== undefined;
}

/*
 * The mask of the channels that move the root, the trunk or a leg, which a leg
 * fit reads.
 */
const LEGGED: number = maskOf(["root", "trunk", "leftLeg", "rightLeg"]);
