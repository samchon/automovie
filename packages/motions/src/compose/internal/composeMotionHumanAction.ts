import { AutoMovieEngineMotionStack } from "@automovie/engine";
import type {
  AutoMovieMotionHumanChannel,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanArmCarry,
  IAutoMovieMotionHumanArmTrajectory,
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
import { humanContactSeconds } from "./humanContactSeconds";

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
 * writers within that one call. A writer receives that evaluation through its
 * prefix reader. A posture or prefix reader may demand only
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
): IComposedHumanActionPlan {
  const duration: number = props.clock.end;
  if (Math.abs(props.base.end - duration) > 1e-6)
    throw new Error("A composed action's base lasts as long as its clock");
  const lean: IAutoMovieMotionHumanModifier | undefined = props.lean;
  const leanMask: number = lean === undefined ? 0 : maskOf(lean.channels);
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
  const leanAt: number | undefined = lean === undefined ? undefined : boundary;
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
    projection: Projection;
    base: BaseReader;

    /*
     * The explicit context the plan's posture was called with, which every
     * primitive's write of this evaluation receives.
     */
    evaluation?: IAutoMovieMotionHumanEvaluation;

    /** The clamped second requested by the caller. */
    time: number;

    /** Whether the requested second reads the outgoing side of its boundary. */
    outgoing: boolean;

    /*
     * That second's completed prefixes.
     */
    first: Prefixes;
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
  type BaseReader = (demand: number) => IAutoMovieMotionHumanActionPlan.Read;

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
    mask: number;
    reads: IReads;
    spansAction: boolean;
  }

  /*
   * Primitives written in order, and the prefix that holds them all.
   */
  interface IChain {
    writers: readonly IWriter[];
    prefix: Prefix;
    base: IAutoMovieMotionHumanActionPlan;
    choices: IAutoMovieHumanLimbGoal.Choices | undefined;
  }

  interface IArmSlot {
    first: number;
    slot: number;
    member: number;
    members: readonly IAutoMovieMotionHumanArmCarry.ICarry[];
    stage: NonNullable<IAutoMovieMotionHumanPrimitive.IArmPlan["stage"]>;
  }

  const authoredArmGroups: {
    declaration: IAutoMovieMotionHumanPrimitive.IArmPlan["group"];
    members: {
      index: number;
      armPlan: IAutoMovieMotionHumanPrimitive.IArmPlan;
    }[];
  }[] = [];
  for (const [index, { armPlan }] of primitives.entries()) {
    if (armPlan === undefined) continue;
    const found = authoredArmGroups.find(
      ({ declaration }): boolean => declaration === armPlan.group,
    );
    const member = { index, armPlan };
    if (found === undefined)
      authoredArmGroups.push({ declaration: armPlan.group, members: [member] });
    else found.members.push(member);
  }
  const stagedArms: (IArmSlot | undefined)[] = [];
  for (const [slot, group] of authoredArmGroups.entries()) {
    const leader = group.members.find(
      ({ armPlan }) => armPlan.stage !== undefined,
    );
    if (leader === undefined) continue;
    const ordered = group.members.sort(
      (a, b) => a.armPlan.member - b.armPlan.member,
    );
    const members: IAutoMovieMotionHumanArmCarry.ICarry[] = [];
    let previous: number | undefined;
    for (const { index, armPlan } of ordered) {
      // A caller can place the same declared member on separate windows.
      if (armPlan.member !== previous) members.push(armPlan.carry);
      previous = armPlan.member;
      if (armPlan.stage === undefined) continue;
      stagedArms[index] = {
        first: leader.index,
        slot,
        member: members.length - 1,
        members,
        stage: armPlan.stage,
      };
    }
  }

  const provisional: IChain = prepareComposition(base, primitives, "prepare");
  const preparedPosture = preparePosture(provisional);

  // Primitives that move only the head, the arms and the hands leave the
  // root, the trunk and the legs as the base keeps them: still wherever the
  // base keeps its legs still or holds still altogether.
  const legsStill: { start: number; end: number } | undefined = claims.some(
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
    humanContactSeconds({ contact: props.contact, events });
  const plan: IComposedHumanActionPlan = {
    end: duration,
    events,
    contacts,
    ...(provisional.choices === undefined
      ? {}
      : {
          armChoices: provisional.choices,
          ...(base.goals === undefined
            ? {}
            : { goals: bindChoices(base.goals, provisional.choices) }),
        }),
    ...(follows.length === 0 ? {} : { follows }),
    ...(legsStill === undefined ? {} : { legsStill }),
    channels: channelsOf(
      provisional.writers.reduce(
        (sum: number, { mask }: IWriter): number => sum | mask,
        leanMask,
      ),
    ),
    ...(props.contact === undefined ? {} : { contact: props.contact }),
    ...(base.holds === undefined ? {} : { holds: base.holds }),
    // Solved once the performance is placed: the base's own solution, then
    // each primitive's on the posture so far (`IAutoMovieMotionHumanPrimitive.ready`).
    ...(base.prepare === undefined && !primitives.some(readies)
      ? {}
      : {
          prepare: (): IComposedHumanActionPlan => {
            const readyBase: IAutoMovieMotionHumanActionPlan =
              base.prepare?.() ?? base;
            const choices = combineChoices(
              readyBase.armChoices,
              provisional.writers,
            );
            const source: IAutoMovieMotionHumanActionPlan =
              choices === undefined
                ? readyBase
                : {
                    ...readyBase,
                    armChoices: choices,
                    ...(readyBase.goals === undefined
                      ? {}
                      : { goals: bindChoices(readyBase.goals, choices) }),
                  };
            const ready: IChain = prepareComposition(
              source,
              provisional.writers.map(
                ({ primitive }: IWriter): IAutoMovieMotionHumanPrimitive =>
                  primitive,
              ),
              "ready",
            );
            const { prepare: _prepare, ...rest } = plan;
            const read = preparePosture(ready);
            return {
              ...rest,
              contacts: [
                ...readyBase.contacts,
                ...ready.writers.flatMap(
                  ({
                    primitive,
                  }: IWriter): readonly IAutoMovieMotionHumanContactWindow[] =>
                    primitive.contacts ?? [],
                ),
              ],
              posture: read(),
              preparePosture: read,
              prepareOutgoing: () => preparePosture(ready, true)(),
              ...(ready.choices === undefined
                ? {}
                : { armChoices: ready.choices }),
              ...(source.goals === undefined ? {} : { goals: source.goals }),
            };
          },
        }),
    ...(weapons.length === 0 ? {} : { weapons }),
    ...(base.stop === undefined
      ? {}
      : {
          stop: (events: readonly IAutoMovieMotionWeaponContact[]): void =>
            base.stop!(events),
        }),
    posture: preparedPosture(),
    preparePosture: preparedPosture,
    prepareOutgoing: () => preparePosture(provisional, true)(),
  };
  return plan;

  /*
   * A second of the action, the nearest end outside it.
   */
  function clamped(t: number): number {
    return Math.min(duration, Math.max(0, t));
  }

  function preparePosture(
    chain: IChain,
    outgoing: boolean = false,
  ): (
    channels?: readonly AutoMovieMotionHumanChannel[],
  ) => IAutoMovieMotionHumanActionPlan.Read {
    return (
      channels?: readonly AutoMovieMotionHumanChannel[],
    ): IAutoMovieMotionHumanActionPlan.Read => {
      const demand: number = channels === undefined ? ALL : maskOf(channels);
      const base: BaseReader = prepareBase(
        chain.base,
        chain.writers,
        demand,
        leanAt,
      );
      return (
        t: number,
        projection?: Projection,
        evaluation?: IAutoMovieMotionHumanEvaluation,
      ): IAutoMovieMotionHumanPosture => {
        const time: number = clamped(t);
        return chain.prefix(
          time,
          {
            time,
            outgoing,
            first: { completed: [] },
            projection,
            base,
            evaluation: withChoices(evaluation, chain.choices),
          },
          demand,
        );
      };
    };
  }

  /*
   * A prefix's reader: in the caller's evaluation, or in its own during
   * preparation or when lent a different projector.
   */
  function prepareReader(
    prefix: Prefix,
    base: BaseReader,
    current?: Evaluation,
    choices?: IAutoMovieMotionHumanEvaluation["armChoices"],
  ): IAutoMovieMotionHumanPrimitive.Reader {
    return (
      t: number,
      channels?: readonly AutoMovieMotionHumanChannel[],
      projector?: Projection,
      evaluation?: IAutoMovieMotionHumanEvaluation,
    ): IAutoMovieMotionHumanPosture => {
      const demand: number = channels === undefined ? ALL : maskOf(channels);
      const time: number = clamped(t);
      const active: Evaluation =
        current !== undefined &&
        (projector === undefined || projector === current.projection) &&
        (evaluation === undefined || evaluation === current.evaluation)
          ? current
          : {
              time,
              outgoing: current?.time === time && current.outgoing,
              first: { completed: [] },
              projection: projector ?? current?.projection,
              base,
              evaluation: withChoices(
                evaluation,
                current?.evaluation?.armChoices ?? choices,
              ),
            };
      return prefix(time, active, demand);
    };
  }

  /*
   * A second's completed prefixes on an evaluation. One evaluation reads one
   * second, whose prefixes stand in the scope itself and are shared by its
   * writers; a primitive that reads its prefix at another second reads that
   * second's prefixes afresh.
   */
  function prefixesAt(t: number, current: Evaluation): Prefixes {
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
   * Plan and place writers in order, with the lean between the body and arms.
   * The prefix for each writer already contains its predecessors at this stage.
   */
  function prepareComposition(
    source: IAutoMovieMotionHumanActionPlan,
    parts: readonly IAutoMovieMotionHumanPrimitive[],
    stage: "prepare" | "ready",
  ): IChain {
    const solvedArms: (readonly IAutoMovieMotionHumanArmTrajectory.Played[])[] =
      [];
    const basePrefix: Prefix = prepareRemembered(
      0,
      (
        t: number,
        current: Evaluation,
        demand: number,
      ): IAutoMovieMotionHumanPosture =>
        current.base(demand)(
          t,
          current.projection,
          current.evaluation,
        ),
    );
    const under: IChain = prepareChain(
      basePrefix,
      parts.slice(0, boundary),
      0,
      stage,
      source,
      [],
      solvedArms,
    );
    if (stage === "prepare" && lean?.prepare !== undefined)
      lean.prepare({
        before: prepareReader(
          under.prefix,
          prepareBase(source, under.writers, ALL),
          undefined,
          under.choices,
        ),
      });
    const over: IChain = prepareChain(
      lean === undefined ? under.prefix : prepareLeaned(lean, under.prefix),
      parts.slice(boundary),
      boundary,
      stage,
      source,
      under.writers,
      solvedArms,
      leanAt,
    );
    return {
      writers: [...under.writers, ...over.writers],
      prefix: over.prefix,
      base: source,
      choices: over.choices,
    };
  }

  /*
   * The prefixes of primitives in order on the prefix beneath them, the first of
   * them standing at a place of the composition.
   */
  function prepareChain(
    beneath: Prefix,
    parts: readonly IAutoMovieMotionHumanPrimitive[],
    first: number,
    stage: "prepare" | "ready",
    base: IAutoMovieMotionHumanActionPlan,
    previous: readonly IWriter[],
    solvedArms: (readonly IAutoMovieMotionHumanArmTrajectory.Played[])[],
    prefixLeanAt?: number,
  ): IChain {
    let prefix: Prefix = beneath;
    const written: IWriter[] = [];
    let choices = combineChoices(base.armChoices, previous);
    for (const [i, source] of parts.entries()) {
      const prepareBefore = (): IAutoMovieMotionHumanPrimitive.Reader =>
        prepareReader(
          prefix,
          prepareBase(base, [...previous, ...written], ALL, prefixLeanAt),
          undefined,
          choices,
        );
      const index: number = first + i;
      const arm: IArmSlot | undefined = stagedArms[index];
      let staged: IAutoMovieMotionHumanPrimitive | undefined;
      if (stage === "prepare" && arm !== undefined) {
        if (index === arm.first)
          solvedArms[arm.slot] = arm.stage.solve(prepareBefore(), arm.members);
        staged = arm.stage.bind(solvedArms[arm.slot]![arm.member]!);
      } else
        staged = stage === "prepare"
          ? source.prepare?.(prepareBefore())
          : source.ready?.(prepareBefore(), base);
      const primitive: IAutoMovieMotionHumanPrimitive =
        staged === undefined ? source : preparedWriter(source, staged);
      const channels: readonly AutoMovieMotionHumanChannel[] =
        primitive.plays === undefined
          ? primitive.channels
          : [...primitive.channels, ...primitive.plays];
      const writer: IWriter = {
        primitive,
        mask: maskOf(channels),
        reads: prepareReads(primitive.reads),
        spansAction: primitive.start <= 0 && primitive.end >= duration,
      };
      prefix = prepareRemembered(
        first + i + 1,
        prepareWritten(prefix, writer, prepareHumanChannelMerge(channels)),
      );
      written.push(writer);
      if (primitive.armChoice !== undefined)
        choices = combineChoices(choices, [writer]);
    }
    return { writers: written, prefix, base, choices };
  }

  /*
   * Preparation replaces the writer. Claims and authored contacts belong to
   * the primitive supplied to the composition, including its caller's additions.
   */
  function preparedWriter(
    source: IAutoMovieMotionHumanPrimitive,
    staged: IAutoMovieMotionHumanPrimitive,
  ): IAutoMovieMotionHumanPrimitive {
    const {
      prepare: _prepare,
      armPlan: _armPlan,
      ready: _ready,
      write: _write,
      ...shape
    } = source;
    return {
      ...shape,
      ...(staged.armChoice === undefined ? {} : { armChoice: staged.armChoice }),
      ...(staged.ready === undefined ? {} : { ready: staged.ready }),
      write: staged.write,
    };
  }

  function combineChoices(
    inherited: IAutoMovieHumanLimbGoal.Choices | undefined,
    writers: readonly IWriter[],
  ): IAutoMovieHumanLimbGoal.Choices | undefined {
    let combined:
      | Map<object, IAutoMovieMotionHumanPrimitive["write"]>
      | undefined;
    for (const { primitive: { armChoice } } of writers) {
      if (armChoice === undefined) continue;
      if ((combined ?? inherited)?.get(armChoice.owner) === armChoice.write)
        continue;
      combined ??= new Map(inherited);
      combined.set(armChoice.owner, armChoice.write);
    }
    return combined ?? inherited;
  }

  function bindChoices(
    plan: IAutoMovieMotionHumanActionPlan,
    choices: IAutoMovieHumanLimbGoal.Choices,
  ): IAutoMovieMotionHumanActionPlan {
    function bind(
      read: IAutoMovieMotionHumanActionPlan.Read,
    ): IAutoMovieMotionHumanActionPlan.Read {
      return (t, projection, evaluation) =>
        read(t, projection, withChoices(evaluation, choices));
    }
    const prepare = plan.preparePosture;
    return {
      ...plan,
      armChoices: choices,
      posture: bind(plan.posture),
      ...(prepare === undefined
        ? {}
        : { preparePosture: (channels) => bind(prepare.call(plan, channels)) }),
    };
  }

  function withChoices(
    evaluation: IAutoMovieMotionHumanEvaluation | undefined,
    choices: IAutoMovieMotionHumanEvaluation["armChoices"],
  ): IAutoMovieMotionHumanEvaluation | undefined {
    const incoming = evaluation?.armChoices;
    if (choices === undefined || choices === incoming) return evaluation;
    return {
      ...evaluation,
      armChoices:
        incoming === undefined
          ? choices
          : { get: (owner) => incoming.get(owner) ?? choices.get(owner) },
    };
  }

  /*
   * Prepare the enumerable base demands by tracing each set through the
   * prefix that receives it. An active writer may ask for the whole posture
   * at its preceding prefix, independent of its direct input demand.
   */
  function prepareBase(
    source: IAutoMovieMotionHumanActionPlan,
    writers: readonly IWriter[],
    demand: number,
    prefixLeanAt?: number,
  ): BaseReader {
    const { posture, preparePosture }: IAutoMovieMotionHumanActionPlan = source;
    if (preparePosture === undefined)
      return (): IAutoMovieMotionHumanActionPlan.Read => posture;
    let possible: Set<number> = new Set([demand]);
    for (let i: number = writers.length; i > 0; --i) {
      if (i === prefixLeanAt)
        for (const mask of possible)
          if ((mask & leanMask) !== 0) {
            possible.add(ALL);
            break;
          }
      const writer: IWriter = writers[i - 1]!;
      const beneath: Set<number> = new Set();
      for (const mask of possible) {
        if ((mask & writer.mask) === 0) {
          beneath.add(mask);
          continue;
        }
        if (!writer.spansAction) beneath.add(mask);
        for (const read of writer.reads.options)
          beneath.add((mask & ~writer.mask) | read);
        beneath.add(ALL);
      }
      possible = beneath;
    }
    const readers: (IAutoMovieMotionHumanActionPlan.Read | undefined)[] = [];
    readers[ALL] = posture;
    for (const mask of possible)
      if (mask !== ALL)
        readers[mask] = preparePosture.call(source, channelsOf(mask));
    // Open-ended sampled dependencies and explicit partial `before` queries
    // can introduce a demand that was unavailable at preparation.
    return (mask: number): IAutoMovieMotionHumanActionPlan.Read =>
      readers[mask] ?? preparePosture.call(source, channelsOf(mask));
  }

  /*
   * One primitive written on the prefix before it, where it contributes to the
   * demand. A write may replace a channel without reading it; only its declared
   * prerequisites propagate backward.
   */
  function prepareWritten(
    read: Prefix,
    { primitive, mask, reads }: IWriter,
    merge: Merger,
  ): Prefix {
    const holds: (t: number) => boolean = prepareHolds(primitive, duration);
    const { start: start, end: end }: IAutoMovieMotionHumanPrimitive = primitive;
    return (
      t: number,
      current: Evaluation,
      demand: number,
    ): IAutoMovieMotionHumanPosture => {
      if ((mask & demand) === 0) return read(t, current, demand);
      // An outgoing read includes the ending writer. A writer starting at the
      // seam takes over on ordinary reads, and an instantaneous writer keeps
      // its exact instant on either read.
      const active: boolean =
        current.outgoing && current.time === t && end > start
          ? (start < t || start === 0) && t <= end
          : holds(t);
      if (!active) return read(t, current, demand);
      const own: number = Math.min(end, Math.max(start, t));
      const posture: IAutoMovieMotionHumanPosture = read(
        t,
        current,
        (demand & ~mask) | reads.read(own),
      );
      return merge(
        posture,
        primitive.write(
          posture,
          own,
          prepareReader(read, current.base, current),
          current.projection,
          current.evaluation,
        ),
      );
    };
  }

  /*
   * The prefix beneath the arms, leaned where the lean weighs the second and
   * owns a requested channel. The lean reads the whole posture and merges its
   * channels by its weight.
   */
  function prepareLeaned(
    modifier: IAutoMovieMotionHumanModifier,
    read: Prefix,
  ): Prefix {
    const weightAt: (t: number) => number =
      AutoMovieEngineMotionStack.prepareWeight(modifier.influence);
    const merge: Merger = prepareHumanChannelMerge(modifier.channels);
    return (
      t: number,
      current: Evaluation,
      demand: number,
    ): IAutoMovieMotionHumanPosture => {
      if ((demand & leanMask) === 0) return read(t, current, demand);
      const weight: number = weightAt(t);
      if (!(weight > 0)) return read(t, current, demand);
      const prefixes: Prefixes = prefixesAt(t, current);
      if (prefixes.leaned !== undefined) return prefixes.leaned;
      const posture: IAutoMovieMotionHumanPosture = read(t, current, ALL);
      const written: IAutoMovieMotionHumanPosture = modifier.write({
        posture,
        time: t,
        before: prepareReader(read, current.base, current),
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

/* A composition can supply its outgoing posture to another plan. */
interface IComposedHumanActionPlan extends IAutoMovieMotionHumanActionPlan {
  prepareOutgoing(): IAutoMovieMotionHumanActionPlan.Read;
  prepare?(): IComposedHumanActionPlan;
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
 * Whether a primitive's window holds a second of an action: the last instant of
 * the action belongs to the windows that end with it, and a window of no length
 * is its instant.
 */
function prepareHolds(
  window: Pick<IAutoMovieMotionHumanPrimitive, "start" | "end">,
  duration: number,
): (t: number) => boolean {
  const start: number = window.start;
  const end: number = window.end;
  if (end >= duration) return (t: number): boolean => start <= t;
  if (end <= start) return (t: number): boolean => t === start;
  return (t: number): boolean => start <= t && t < end;
}

/*
 * The channel mask a primitive reads at a second of its window.
 */
function prepareReads(
  source: IAutoMovieMotionHumanPrimitive.IReadInput | undefined,
): IReads {
  if (source === undefined) return { read: (): number => ALL, options: [ALL] };
  const reads: IAutoMovieMotionHumanPrimitiveReads = readDependency(source);
  if (reads.type === "sampled") {
    if (reads.options !== undefined) {
      const options: readonly number[] = reads.options.map(maskOf);
      return {
        read: (t: number): number => options[reads.select(t)]!,
        options,
      };
    }
    const sample: IAutoMovieMotionHumanPrimitiveReadChannels = reads.sample;
    return {
      read: (t: number): number => maskOf(sample(t)),
      options: [],
    };
  }
  const fixed: number = maskOf(reads.channels);
  return { read: (): number => fixed, options: [fixed] };
}

/*
 * A primitive's prepared prerequisites and its known demand alternatives.
 */
interface IReads {
  read: (t: number) => number;
  options: readonly number[];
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
 * A channel's bit, on its place in the order.
 */
function bitOf(channel: AutoMovieMotionHumanChannel): number {
  return 1 << HUMAN_CHANNEL_ORDER.indexOf(channel);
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
