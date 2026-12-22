import type {
  IAutoMovieCompilerFinding,
  IAutoMovieMotionSample,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IBodySupports } from "../body-solve/IBodySupports";
import type { IHumanAction } from "../human-action/IHumanAction";
import { mergeGrips } from "../human-action/mergeGrips";
import { prepareGoalFits } from "../human-action/prepareGoalFits";
import { prepareGripGoals } from "../human-action/prepareGripGoals";
import { prepareLimbBinder } from "../human-action/prepareLimbBinder";
import { preparePersonBearing } from "../human-bearing/preparePersonBearing";
import { custodyProps } from "../human-custody/custodyProps";
import { prepareCustody } from "../human-custody/prepareCustody";
import type { IGoalTrack } from "../human-goals/IGoalTrack";
import type { IPreparedGoals } from "../human-goals/IPreparedGoals";
import { prepareGoals } from "../human-goals/prepareGoals";
import { prepareGripDrive } from "../human-hand/prepareGripDrive";
import { isMount, prepareMount } from "../human-mount/prepareMount";
import { prepareRelease } from "../human-release/prepareRelease";
import { carryRiders } from "../human-ride/carryRiders";
import type { IRide } from "../human-ride/IRide";
import { prepareRide } from "../human-ride/prepareRide";
import type { RideRoot } from "../human-ride/RideRoot";
import { prepareStrike } from "../human-strike/prepareStrike";
import { prepareTrace } from "../human-trace/prepareTrace";
import type { IKinematicBinding } from "./IKinematicBinding";
import { initialCustody } from "./initialCustody";
import type { IPerformanceSnapshot } from "./IPerformanceSnapshot";
import type { IReferences } from "./IReferences";
import type { IRefusal } from "./IRefusal";
import type { IStage } from "./IStage";
import type { prepareActorReads } from "./prepareActorReads";
import { prepareDraft } from "./prepareDraft";
import type { IRetainedProps } from "./retainedProps";

/** The bearings of one performer while the laws state them. */
type IBearings = { [K in keyof IBodySupports]: IBodySupports[K][number][] };

/** What one pass over the actions comes to. */
type IPass =
  | { readonly type: "bound"; readonly value: IReferences }
  | { readonly type: "refused"; readonly refusals: readonly IRefusal[] }
  | { readonly type: "failed"; readonly errors: readonly IAutoMovieCompilerFinding[] };

interface IInput {
  readonly snapshot: IPerformanceSnapshot;
  readonly demand: Reader.IRequest;
  readonly binding: IKinematicBinding;
  readonly reads: prepareActorReads.IReads;
  readonly faces: ReadonlyMap<string, (second: number) => Omit<IAutoMovieMotionSample, "pose">>;
}

const refused = (refusals: readonly IRefusal[]): IPass => ({ type: "refused", refusals });
const failed = ({ errors }: { readonly errors: readonly IAutoMovieCompilerFinding[] }): IPass => ({ type: "failed", errors });

/**
 * Bind the goals, contacts, bearings and holds of a whole performance.
 *
 * An early law gives the later ones what they read, so an action that one of
 * them refuses may have left something behind. A pass with a refusal is
 * therefore thrown away, and the next one binds the other actions from the
 * start. No body is solved in here.
 *
 * @returns What the remaining actions state, with every refusal. It fails where
 *   no single action can be left out.
 */
export function bindReferences(input: IInput): IAutoMovieResult<IStage<IReferences>, IAutoMovieCompilerFinding, null> {
  const { snapshot, binding: { props, rigs } } = input;
  const { timing } = snapshot;
  const initial = initialCustody(props, rigs, timing.interval);
  if (!initial.success) return initial;
  const refusals: IRefusal[] = [];
  /** The refused action that each prop would have been moved by. */
  const missing = new Map<string, IRefusal>();
  let humans: readonly IHumanAction[] = timing.humans ?? [];
  let entered: readonly Reader.ICustody[] = initial.value;
  for (;;) {
    const left: IPerformanceSnapshot = refusals.length ? { ...snapshot, timing: { ...timing, humans } } : snapshot;
    const pass = bindPass({ ...input, snapshot: left }, entered, missing);
    if (pass.type === "bound") return { success: true, value: { value: pass.value, refusals } };
    if (pass.type === "failed")
      return { success: false, value: null, errors: [...refusals.flatMap(({ errors }) => errors), ...pass.errors] };
    refusals.push(...pass.refusals);
    const count: number = humans.length + entered.length;
    for (const refusal of pass.refusals) {
      const { performer, action, entry } = refusal;
      const names = ({ row }: IHumanAction): boolean => row.performer === performer &&
        (action === null || (row.action === action && row.entry === entry));
      for (const prop of humans.filter(names).flatMap(({ parts }) => custodyProps(parts)))
        if (!missing.has(prop)) missing.set(prop, refusal);
      if (action === null) entered = entered.filter(({ carrier }) => carrier !== performer);
      humans = humans.filter((human) => !names(human));
    }
    // A refusal of nothing that is left would come back in every pass.
    if (humans.length + entered.length === count)
      return { success: false, value: null, errors: refusals.flatMap(({ errors }) => errors) };
  }
}

/** Bind the actions of a snapshot, up to the first stage that refuses one. */
function bindPass(
  { snapshot, demand, binding, reads, faces }: IInput,
  entered: readonly Reader.ICustody[],
  missing: Map<string, IRefusal>,
): IPass {
  const { performers, plans, rigs, props, pending, station } = binding;
  const { timing } = snapshot;
  const humans: readonly IHumanAction[] = timing.humans ?? [];
  const terminal = timing.interval.end;
  const has = (...types: readonly IHumanAction.Part["type"][]): boolean =>
    humans.some(({ parts }) => parts.some(({ type }) => types.includes(type)));

  // ---- the holds
  const contacts: Reader.IContact[] = plans.flatMap((plan) => plan.contacts);
  const carrier = reads.carrier();
  const staged: IRetainedProps = { ...props, carrier(id, site, instant, chosen) {
    const place = site === undefined ? undefined : binding.cloth?.(id, site, instant);
    return place === undefined ? carrier(id, site, instant, chosen) : place ?? undefined;
  } };
  const custody = prepareCustody(snapshot, staged, rigs, entered, (id, instant) => reads.base(id, instant), contacts, true,
    station, missing);
  if (custody.refusals.length) return refused(custody.refusals);
  const held = custody.value;
  // A rod between a hand and its plant has the joints that the hand gives it.
  const material: IRetainedProps = held.bends.size ? { ...staged, drives: props.drives?.bending?.bent(held.bends) } : staged;
  const bind = prepareLimbBinder(true);
  const grips = prepareGripGoals(held.arms, rigs, bind);
  if (!grips.success) return failed(grips);
  contacts.push(...held.contacts);
  const footfalls = plans.flatMap((plan) => plan.footfalls).sort((a, b) => a.filmSecond - b.filmSecond);
  const draft = prepareDraft({ snapshot, demand, binding, reads, faces, held, material, footfalls });

  // ---- what the laws add to them
  const arms: IGoalTrack[] = [...held.goals ?? []];
  const consumed = new Set<IHumanAction.Part>();
  const supports = new Map<string, IBearings>();
  function bearingsOf(id: string): IBearings {
    const known: IBearings = supports.get(id) ?? { terms: [], pins: [], unbalanced: [], loads: [] };
    supports.set(id, known);
    return known;
  }
  for (const { id, bearings } of plans) if (bearings) {
    const own: IBearings = bearingsOf(id);
    own.terms.push(...bearings.terms);
    own.pins.push(...bearings.pins);
    own.unbalanced.push(...bearings.unbalanced);
  }
  for (const [id, loads] of held.loads) bearingsOf(id).loads.push(...loads);
  function collect(result: IPreparedGoals): void {
    for (const [contact, terms] of result.terms ?? []) bearingsOf(contact.performer).terms.push({ contact, terms });
    for (const pin of result.pins ?? []) bearingsOf(pin.performer).pins.push(pin);
    for (const [id, loads] of result.loads ?? []) bearingsOf(id).loads.push(...loads);
    for (const part of result.consumed) consumed.add(part);
    if (result.contacts) contacts.push(...result.contacts);
    arms.push(...result.arms);
  }

  // ---- the limbs as far as they are bound
  // A supporting wrist cannot read a moving grip until its lead reach
  // has been bound. The base read that binds the reach precedes this fit.
  let activeGrips = grips.value;
  if (activeGrips.some((grip) => grip.follows) && has("reachArm"))
    activeGrips = activeGrips.filter((grip) => !grip.follows);
  const roots = new Map<string, RideRoot[]>();
  const first = prepareGoalFits(mergeGrips(activeGrips, arms), rigs, terminal, bind);
  if (!first.success) return failed(first);
  let fits: prepareActorReads.Fits = first.value;
  const state = (over: prepareActorReads.Fits = fits): prepareDraft.IState => ({ fits: over, custody: held.custody, contacts });
  function refit() {
    const combined = prepareGoalFits(mergeGrips(activeGrips, arms), rigs, terminal, bind);
    if (combined.success) fits = carryRiders(roots, rigs, combined.value);
    return combined;
  }
  function carry(ride: IRide) {
    collect(ride);
    for (const [id, spans] of ride.unbalanced) bearingsOf(id).unbalanced.push(...spans);
    for (const [id, root] of ride.roots) roots.set(id, [...roots.get(id) ?? [], root]);
    return refit();
  }
  const done = (rest: Pick<IReferences, "locators" | "release">): IPass => ({ type: "bound", value: {
    snapshot, draft, fits, held, grips: grips.value, arms, contacts, supports, consumed, ...rest } });

  const swing = humans.some(({ parts }) => parts.some((part) => part.type === "custodyLaunch" && part.props.swing));
  if (!pending.size && !swing) return done({ locators: [], release: null });

  // ---- bodies that carry each other
  const mounted = new Map<string, Set<number>>();
  for (const action of humans) if (action.parts.some((part) => isMount(action, part))) {
    const { performer, interval } = action.row;
    const exits = mounted.get(performer) ?? new Set<number>();
    exits.add(interval.end);
    mounted.set(performer, exits);
  }
  if (mounted.size) {
    const mount = prepareMount(snapshot, draft.context(state()), contacts);
    if (!mount.success) return failed(mount);
    const bound = carry(mount.value);
    if (!bound.success) return failed(bound);
    footfalls.push(...mount.value.footfalls);
    footfalls.sort((a, b) => a.filmSecond - b.filmSecond);
  }
  if (humans.some(({ parts }) => parts.some((part) => part.type === "ride" ||
      (part.type === "stand" && part.props.on !== undefined)))) {
    const ride = prepareRide(snapshot, draft.context(state()), contacts, mounted, first.value);
    if (!ride.success) return failed(ride);
    const bound = carry(ride.value);
    if (!bound.success) return failed(bound);
  }
  if (has("bearPerson")) {
    const bearing = preparePersonBearing(humans, draft.context(state()));
    if (bearing.refusals.length) return refused(bearing.refusals);
    const bound = carry(bearing.value);
    if (!bound.success) return failed(bound);
  }

  // ---- throws and blows
  const riding = fits;
  const prior = draft.reader(state());
  const before = draft.context(state(), () => prior);
  let release: IReferences["release"] = null;
  if (swing) {
    // Yield passive carry tails on each releasing arm before sampling the
    // throw's base pose: releaseSwing owns [swing.start, swing.end], and
    // mergeGrips will truncate the passive carry tail at swing.start once
    // the swing track is collected.
    const yields = yieldSwings(humans, held.contacts);
    let releaseBefore = before;
    let releasePrior = prior;
    if (yields.length) {
      const trimmed = mergeGrips(activeGrips, yields).slice(0, -yields.length);
      const yielded = prepareGoalFits(mergeGrips(trimmed, arms), rigs, terminal, bind);
      if (!yielded.success) return failed(yielded);
      const open = state(carryRiders(roots, rigs, yielded.value));
      const released = draft.reader(open);
      releasePrior = released;
      releaseBefore = draft.context(open, () => released);
    }
    const result = prepareRelease(snapshot, releaseBefore, releasePrior);
    if (!result.success) return failed(result);
    release = result.value;
    collect(release);
  }
  const strike = prepareStrike(snapshot, { ...before, traceEntry: draft.entry(fits) });
  if (strike.refusals.length) return refused(strike.refusals);
  const { locators } = strike.value;
  collect(strike.value);
  if (arms.length) {
    const combined = refit();
    if (!combined.success) return failed(combined);
  }

  // ---- reaches and grips
  // A parry reads the incoming blade. A later take reads that fitted
  // parry, never its own moving grip or an unfinished opposing solve.
  const takes = new Set(humans.filter(({ parts }) => parts.some((part) =>
    (part.type === "entered" || part.type === "enteredStanding" || part.type === "standingEntry") &&
    part.props.require?.held?.some((item) => item.takenBy))));
  for (const take of takes.size ? [false, true] : [false]) {
    const active = takes.size ? { ...snapshot, timing: { ...timing,
      humans: humans.filter((action) => takes.has(action) === take) } } : snapshot;
    const current = fits === riding ? before : draft.context(state());
    const carriedDrives: { row: Reader.IAction; part: Extract<IHumanAction.Part, { type: "gripDrive" }> }[] = [];
    const goals = prepareGoals(active, current.props, rigs, performers, current.base, held.custody, locators,
      draft.entry(fits), carriedDrives, held);
    if (!goals.success) return refused(goals.refusals);
    collect(goals.value);
    const attach = activeGrips !== grips.value && (take || !takes.size);
    if (attach) activeGrips = grips.value;
    if (attach || goals.value.arms.length) {
      const combined = refit();
      if (!combined.success) return failed(combined);
    }
    // Bind the operating hand to the posed carrier, not to its entry
    // stance. The prior reader has no dependency on the operating arm.
    if (!carriedDrives.length) continue;
    const carried = draft.context(state());
    const faults: IRefusal[] = [];
    for (const { row, part } of carriedDrives) {
      const result = prepareGripDrive(carried, new Map(), row, part.props);
      faults.push(...result.refusals);
      if (!result.value) continue;
      arms.push(result.value.arm);
      contacts.push(...result.value.contacts);
      consumed.add(part);
    }
    if (faults.length) return refused(faults);
    const combined = refit();
    if (!combined.success) return failed(combined);
  }
  const trace = prepareTrace(snapshot, draft.context(state()), draft.entry(fits));
  if (trace.refusals.length) return refused(trace.refusals);
  collect(trace.value);
  if (trace.value.arms.length) {
    const combined = refit();
    if (!combined.success) return failed(combined);
  }
  return done({ locators, release });
}

/** The moments at which a hand that carries a prop hands its arm over to a swing. */
function yieldSwings(humans: readonly IHumanAction[], held: readonly Reader.IContact[]): IGoalTrack[] {
  return humans.flatMap(({ row, parts }) => parts.flatMap((part): IGoalTrack[] => {
    if (part.type !== "custodyLaunch" || !part.props.swing) return [];
    const { swing: { start: opening }, sides, prop, from } = part.props;
    const start = row.instants.find((instant) => instant.name === opening)?.filmSecond;
    if (start === undefined) return [];
    return sides.flatMap((side): IGoalTrack[] => {
      // A hand without a named prop swings what it holds. An empty one has no tail to yield.
      const own: string | undefined = from?.prop ?? prop ?? held.flatMap((contact) =>
        contact.performer === row.performer && contact.part === `${side}Hand` && contact.kind === "grip" &&
        contact.support.kind === "prop" && contact.start <= start && start < contact.end
          ? [contact.support.subject] : [])[0];
      return own === undefined ? [] : [{
        performer: row.performer, action: row.action, limb: `${side}Arm`, held: own,
        start, end: start, at: () => ({ success: true, value: null }),
      }];
    });
  }));
}
