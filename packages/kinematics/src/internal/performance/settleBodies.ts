import type {
  AutoMovieHumanLimb,
  IAutoMovieCompilerFinding,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IBodyLoad } from "../body-solve/IBodyLoad";
import type { IBodyPin } from "../body-solve/IBodyPin";
import type { IBodySupports } from "../body-solve/IBodySupports";
import { prepareBodyFits } from "../body-solve/prepareBodyFits";
import { bindJuggleThrows } from "../hand-laws/bindJuggleThrows";
import type { ApplyGoals } from "../human-action/ApplyGoals";
import type { IHumanAction } from "../human-action/IHumanAction";
import { mergeGrips } from "../human-action/mergeGrips";
import { prepareGoalFits } from "../human-action/prepareGoalFits";
import { prepareLimbBinder } from "../human-action/prepareLimbBinder";
import { admitTaken } from "../human-against/admitTaken";
import { prepareBearingCompress } from "../human-bearing/prepareBearingCompress";
import type { ICustodyPlan } from "../human-custody/ICustodyPlan";
import type { IGoalTrack } from "../human-goals/IGoalTrack";
import { prepareHandContacts } from "../human-hand/prepareHandContacts";
import type { IInterceptPlan } from "../human-intercept/IInterceptPlan";
import { pairedReleases } from "../human-intercept/pairedReleases";
import { prepareIntercept } from "../human-intercept/prepareIntercept";
import { prepareSurfaceDrop } from "../human-intercept/prepareSurfaceDrop";
import type { prepareAdditions } from "../human-layers/prepareAdditions";
import { prepareFingerOverlay } from "../human-layers/prepareFingerOverlay";
import { prepareHeldLook } from "../human-layers/prepareHeldLook";
import { motionFailure } from "../motion/motionFailure";
import type { IPreparedFlights } from "../projectile-flight/IPreparedFlights";
import { prepareFlights } from "../projectile-flight/prepareFlights";
import { prepareImpacts } from "../projectile-impact/prepareImpacts";
import type { IKinematicBinding } from "./IKinematicBinding";
import type { IReferences } from "./IReferences";
import type { IStage } from "./IStage";
import type { prepareActorReads } from "./prepareActorReads";
import type { prepareDraft } from "./prepareDraft";
import type { Rigs } from "./retainedRigs";

type Layers = ReadonlyMap<string, Pick<prepareAdditions.IProps, "layers" | "led">>;

/**
 * Solve the bodies over their references and show the whole performance.
 *
 * What depends on a solved body is bound after it: flights, impacts, catches and
 * the fingers. A stage after the solve leaves out what it refuses and goes on, so
 * the reader still serves to look at the fault.
 *
 * @param props.face Prepares the faces that wait for the settled bodies, and tells what is wrong with them.
 * @returns The reader with every error, or no reader where nothing can be shown.
 */
export function settleBodies({ references, binding, reads, layers, face }: {
  readonly references: IReferences;
  readonly binding: IKinematicBinding;
  readonly reads: prepareActorReads.IReads;
  readonly layers: Layers;
  face(read: (id: string, instant: Reader.IInstant) => Reader.ISubject | null): readonly IAutoMovieCompilerFinding[];
}): IAutoMovieResult<Reader, IAutoMovieCompilerFinding, Reader | null> {
  const { snapshot, draft, held, grips, arms, supports, locators, release } = references;
  const { plans, rigs, pending, request, measured } = binding;
  const { timing } = snapshot;
  const humans: readonly IHumanAction[] = timing.humans ?? [];
  const terminal = timing.interval.end;
  const bind = prepareLimbBinder(true);
  const contacts: Reader.IContact[] = [...references.contacts];
  const consumed = new Set(references.consumed);
  const errors: IAutoMovieCompilerFinding[] = [];
  const dropped = new Set<IHumanAction>();
  const has = (...types: readonly IHumanAction.Part["type"][]): boolean =>
    humans.some(({ parts }) => parts.some(({ type }) => types.includes(type)));
  /** Keep what a stage could bind and remember what it refused. */
  function take<T>({ value, refusals }: IStage<T>): T {
    for (const { performer, action, entry, errors: found } of refusals) {
      errors.push(...found);
      for (const human of humans) if (human.row.performer === performer &&
          (action === null || (human.row.action === action && human.row.entry === entry))) dropped.add(human);
    }
    return value;
  }
  const stop = ({ errors: found }: { readonly errors: readonly IAutoMovieCompilerFinding[] }):
  IAutoMovieResult.IFailure<null, IAutoMovieCompilerFinding> => ({ success: false, value: null, errors: [...errors, ...found] });

  /** Let the whole body answer for what the limbs of these goals cannot reach alone, and for these layers. */
  function settle(stage: IKinematicBinding.ISolve["stage"], goals: prepareActorReads.Fits, performers: readonly string[], worn: Layers,
    bearings: ReadonlyMap<string, IBodySupports>, ties: ICustodyPlan["ties"]) {
    const bodies = prepareBodyFits({ fits: goals, performers, layers: worn, supports: bearings, ties, rigs, actions: timing.actions, contacts,
      interval: timing.interval, material: (id) => measured?.(id) ?? null,
      read: (id, instant) => reads.base(id, instant, goals) ?? null,
      solve: (group, search) => binding.solve ? binding.solve({ stage, performers: group }, search) : search() });
    for (const { performers: group, refusal } of bodies.refusals)
      errors.push(...motionFailure("motion.body", "reach", group.join(", "), "limits that the bodies can keep together",
        refusal.termination === "infeasible"
          ? "No change of the bodies keeps the limits that oppose each other here."
          : "The search for a change that keeps every limit spent its budget here.",
        ["performers", group[0]!], refusal).errors);
    return bodies;
  }

  // ---- the bodies
  const bodies = settle("reference", references.fits, plans.flatMap(({ id, limbed }) => limbed ? [id] : []), layers, supports, held.ties);
  let fits: prepareActorReads.Fits = bodies.fits;
  const retained: Rigs = [...supports.values()].some(({ loads }) => loads.length)
    ? new Map([...rigs].map(([id, rig]) => {
      const loads: readonly IBodyLoad[] = supports.get(id)?.loads ?? [];
      return [id, loads.length ? { ...rig, loads } : rig];
    })) : rigs;
  // The hands have chosen how they hold. The props stay, so each is attached anew.
  const custody: Reader.ICustody[] = held.settle(bodies.turned);
  const state = (over: prepareActorReads.Fits = fits, shown: readonly Reader.IContact[] = contacts): prepareDraft.IState =>
    ({ fits: over, custody, contacts: shown, retained });
  if (has("bearingCompress"))
    fits = take(prepareBearingCompress(humans, draft.context(state()), fits, consumed));

  // ---- what the solved bodies show of the takes and the flights
  const launched = has("custodyLaunch", "custodyLoose");
  const juggled: boolean = held.throws.length > 0;
  const proof = locators.some((item) => item.taken) || humans.some(({ parts }) => parts.some((part) =>
    (part.type === "entered" || part.type === "enteredStanding" || part.type === "standingEntry") &&
    part.props.require?.held?.some((item) => item.takenBy)));
  const prefix = launched || juggled || proof || held.attach ? draft.reader(state()) : undefined;
  if (held.attach && prefix) {
    const attached = held.attach(prefix, custody);
    if (!attached.success) return stop(attached);
  }
  if (proof && prefix) take(admitTaken(snapshot, prefix, locators));
  const velocities = prefix && release?.fitted(prefix);
  if (velocities && !velocities.success) return stop(velocities);
  const requests = humans.flatMap(({ intercept }) => intercept ? [intercept] : []);
  const paired = launched && prefix && requests.length ? pairedReleases(humans, prefix, arms) : undefined;
  if (paired && !paired.success) return stop(paired);
  const relays = paired?.value;
  const thrown = juggled && prefix ? take(bindJuggleThrows(held.throws, prefix)) : undefined;
  const flight = (launched || juggled) && prefix ? prepareFlights(snapshot, prefix, request, velocities?.value,
    relays?.size ? [...relays.values()] : undefined, thrown) : undefined;
  if (flight && !flight.success) return stop(flight);
  let paths = flight?.value;
  if (has("custodyStrike")) {
    const incoming = paths || !prefix ? draft.reader(state(), { flights: paths }) : prefix;
    const impacts = prepareImpacts(snapshot, incoming, request, locators);
    if (!impacts.success) return stop(impacts);
    contacts.push(...impacts.value.contacts);
    paths = paths ? joinFlights([paths, impacts.value]) : impacts.value;
  }
  if (!requests.length || snapshot.releaseOnly) return publish(undefined, contacts, []);

  // ---- the catches, which read the solved flights
  const incoming = draft.reader(state(), { flights: paths });
  const catches = new Map<string, IInterceptPlan>();
  const receiving: IGoalTrack[] = [];
  const occupied = mergeGrips(grips, arms);
  const drops: IPreparedFlights[] = [];
  for (const reception of requests) {
    const relay = reception.release && relays?.get(reception.release.event.id);
    const caught = { ...reception, terminal: relay?.time ?? terminal };
    const plan = prepareIntercept(snapshot, incoming, caught, relay);
    if (!plan.success) return stop(plan);
    const { prop, receiver } = reception.part.props;
    if (receiver.type === "surface" && reception.clock.secured < terminal) {
      const drop = prepareSurfaceDrop(snapshot, incoming, request, caught, plan.value);
      if (!drop.success) return stop(drop);
      drops.push(drop.value);
    }
    if ([...catches.values()].some(({ custody: known }) => known?.prop === prop &&
      reception.clock.caught < known.interval.end && known.interval.start < caught.terminal))
      return stop(motionFailure("motion.intercept", "conflict", prop,
        "a unique receiving grip", "Another receiver already controls this prop."));
    for (const arm of plan.value.arms)
      if (occupied.some((other) => other.performer === arm.performer && other.limb === arm.limb &&
          other.start < (relay?.row.entry ?? arm.end) && arm.start < other.end))
        return stop(motionFailure("motion.intercept", "conflict", arm.limb, "one active target per limb",
          "Another goal already controls the receiving arm.", [arm.performer, arm.action, arm.limb]));
    catches.set(`${reception.performer.length}:${reception.performer}:${reception.action.length}:${reception.action}:${reception.clock.caught}`, plan.value);
    receiving.push(...plan.value.arms);
  }
  if (drops.length) paths = joinFlights(paths ? [paths, ...drops] : drops);
  const received = prepareGoalFits(receiving, rigs, terminal, bind);
  if (!received.success) return stop(received);
  const caught = new Map<string, ApplyGoals>();
  for (const [id, apply] of received.value) {
    const previous = fits.get(id);
    const passing = relays && [...relays.values()].filter((item) => item.row.performer === id);
    const both = (instant: Reader.IInstant, actor: Reader.ISubject) => {
      // Both incoming wrists keep ownership until the release's left limit.
      // The original keyed follow-through owns the stroke on the right.
      if (passing?.some(({ row, time }) => instant.side === "left"
        ? row.entry < instant.filmSecond && instant.filmSecond <= time
        : row.entry <= instant.filmSecond && instant.filmSecond < time)) return apply(instant, actor);
      const before = previous?.(instant, actor);
      if (before && !before.success) return before;
      return apply(instant, before?.value ?? actor);
    };
    // Without terms the hands stay on their holds as the first settle turned them.
    caught.set(id, Object.assign(both, {
      times: [...apply.times ?? [], ...previous?.times ?? []],
      loose: (limb: AutoMovieHumanLimb, instant: Reader.IInstant): boolean =>
        !!apply.loose?.(limb, instant) || !!previous?.loose?.(limb, instant),
      check: (instant: Reader.IInstant, subject: Reader.ISubject): readonly IAutoMovieCompilerFinding[] =>
        [...apply.check?.(instant, subject) ?? [], ...previous?.check?.(instant, subject) ?? []],
    }));
  }
  // The fits underneath already wear the layers. What a body carries has gone
  // with it, so only what keeps its place in the world is asked for again. A
  // body that bears another one has found its balance with it already.
  const kept = new Map([...supports].flatMap(([id, { pins, unbalanced, loads }]) => caught.has(id) ? [[id, { terms: [],
    unbalanced: [...unbalanced, ...loads], loads: [],
    pins: pins.map((pin) => ({ ...pin, at(instant: Reader.IInstant): IBodyPin.IPlace | null {
      const place: IBodyPin.IPlace | null = pin.at(instant);
      return place?.terms ? null : place;
    } })) }] as const] : []));
  fits = new Map([...fits, ...settle("catch", caught, [], new Map(), kept,
    held.ties.filter(({ from, to }) => caught.has(from.performer) && caught.has(to.performer))).fits]);
  // Custody survives the catch. The public contact ledger belongs to the
  // base action active on each interval, including later settled actions.
  const published = [...contacts];
  for (const plan of catches.values()) for (const contact of plan.contacts)
    for (const row of timing.actions) {
      if (row.performer !== contact.performer || row.overlay !== null) continue;
      const start = Math.max(row.interval.start, contact.start);
      const end = Math.min(row.interval.end, contact.end);
      if (start < end) published.push({ ...contact, action: row.action, start, end });
    }
  custody.push(...[...catches.values()].flatMap((plan) => plan.custody ?? []));
  return publish(catches, published, receiving);

  /** Close the hands on what the wrists have reached, and show the whole performance. */
  function publish(
    catches: ReadonlyMap<string, IInterceptPlan> | undefined,
    published: Reader.IContact[],
    received: readonly IGoalTrack[],
  ): IAutoMovieResult<Reader, IAutoMovieCompilerFinding, Reader | null> {
    const wrists = state(fits, published);
    const hand = take(prepareHandContacts(snapshot, {
      ...draft.context(wrists, () => draft.reader(wrists, { flights: paths, catches })), traceEntry: draft.entry(fits),
    }, { contacts: published, goals: mergeGrips(grips, [...arms, ...received]) }));
    published.push(...hand.contacts);
    for (const part of hand.consumed) consumed.add(part);
    if (hand.apply) fits = lay(hand.apply, hand.performers, fits);
    // Authored shapes come last: they lie over holds and idle fingers alike.
    const shapes = prepareFingerOverlay({ actions: humans, contacts: published, rigs, interval: timing.interval });
    if (!shapes.success) return stop(shapes);
    for (const part of shapes.value.consumed) consumed.add(part);
    fits = lay(shapes.value.apply, shapes.value.performers, fits);
    // A gaze follows what the hands have settled, and it moves nothing that they hold.
    const settled = state(fits, published);
    const looked = take(prepareHeldLook({ actions: humans, pending, rigs,
      settled: (id, instant) => reads.base(id, instant, settled.fits),
      carrier: draft.context(settled, () => draft.reader(settled, { flights: paths, catches })).props.carrier! }));
    for (const part of looked.consumed) consumed.add(part);
    fits = lay(looked.apply, looked.performers, fits);
    const shown = fits;
    errors.push(...face((id, instant) => reads.base(id, instant, shown) ?? null));
    for (const human of humans) if (!dropped.has(human)) for (const part of human.parts)
      if (pending.has(part) && !consumed.has(part)) {
        const { performer, action, program } = human.row;
        errors.push(...motionFailure("motion.goal", "service", part.type, "a registered target law",
          `Action ${action} (${program}) for ${performer} has unbound goal part "${part.type}".`,
          [performer, action, part.type]).errors);
      }
    const reader = draft.reader(state(fits, published), { selected: true, flights: paths, catches });
    return errors.length ? { success: false, value: reader, errors } : { success: true, value: reader };
  }
}

/** Show the paths of several launches as one. */
function joinFlights(batches: readonly IPreparedFlights[]): IPreparedFlights {
  return {
    releases: new Map(batches.flatMap((batch) => [...batch.releases])),
    launches: batches.flatMap((batch) => batch.launches),
    interactions: batches.flatMap((batch) => batch.interactions).sort((a, b) => a.filmSecond - b.filmSecond),
    read: (instant) => batches.flatMap((batch) => batch.read(instant)),
  };
}

/** Turn the fingers of these performers after everything that already moves them. */
function lay(apply: ApplyGoals, performers: Iterable<string>, beneath: prepareActorReads.Fits): prepareActorReads.Fits {
  const laid: Map<string, ApplyGoals> = new Map(beneath);
  for (const id of performers) {
    const under: ApplyGoals | undefined = beneath.get(id);
    laid.set(id, Object.assign((instant: Reader.IInstant, actor: Reader.ISubject): ReturnType<ApplyGoals> => {
      const posed = under?.(instant, actor);
      if (posed && !posed.success) return posed;
      return apply(instant, posed?.value ?? actor);
    }, under && { times: under.times, loose: under.loose, terms: under.terms, check: under.check }));
  }
  return laid;
}
