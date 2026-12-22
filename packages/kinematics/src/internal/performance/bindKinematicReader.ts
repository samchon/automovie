import { AutoMovieGeometryRigidTransform as Rigid } from "@automovie/geometry";
import type {
  AutoMovieHumanLimb,
  IAutoMovieCompilerFinding,
  IAutoMovieCompilerRequest,
  IAutoMovieMotionSample,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IBodyLoad } from "../body-solve/IBodyLoad";
import type { IBodyMaterial } from "../body-solve/IBodyMaterial";
import type { IBodyPin } from "../body-solve/IBodyPin";
import type { IBodySupports } from "../body-solve/IBodySupports";
import { prepareBodyFits } from "../body-solve/prepareBodyFits";
import type { prepareGroupContacts } from "../group-contacts/prepareGroupContacts";
import { bindJuggleThrows } from "../hand-laws/bindJuggleThrows";
import type { IHumanAction } from "../human-action/IHumanAction";
import { findGazeShifts } from "../human-face/findGazeShifts";
import { prepareFace } from "../human-face/prepareFace";
import { prepareGripDrive } from "../human-hand/prepareGripDrive";
import { carryLayers } from "../human-layers/carryLayers";
import type { prepareAdditions } from "../human-layers/prepareAdditions";
import { prepareFaceSeen } from "../human-layers/prepareFaceSeen";
import { prepareFingerOverlay } from "../human-layers/prepareFingerOverlay";
import { prepareHumanLayers } from "../human-layers/prepareHumanLayers";
import { motionFailure } from "../motion/motionFailure";
import type { IPreparedFlights } from "../projectile-flight/IPreparedFlights";
import type { IPerformanceSnapshot } from "./IPerformanceSnapshot";
import type { prepareRootTracks } from "./prepareRootTracks";
import { projectPolygon, rigSite, type Rigs } from "./retainedRigs";
import { prepareGoalFits } from "../human-action/prepareGoalFits";
import { prepareLimbBinder } from "../human-action/prepareLimbBinder";
import type { ApplyGoals } from "../human-action/ApplyGoals";
import { mergeGrips } from "../human-action/mergeGrips";
import { prepareGripGoals } from "../human-action/prepareGripGoals";
import { prepareSurfaceDrop } from "../human-intercept/prepareSurfaceDrop";
import { prepareIntercept } from "../human-intercept/prepareIntercept";
import { pairedReleases } from "../human-intercept/pairedReleases";
import type { IInterceptPlan } from "../human-intercept/IInterceptPlan";
import type { ICustodyPlan } from "../human-custody/ICustodyPlan";
import { prepareCustody } from "../human-custody/prepareCustody";
import type { IGoalContext } from "../human-goals/IGoalContext";
import { prepareRelease } from "../human-release/prepareRelease";
import { admitTaken } from "../human-against/admitTaken";
import { prepareStrike, type IStrikeLocator } from "../human-strike/prepareStrike";
import { prepareImpacts } from "../projectile-impact/prepareImpacts";
import { carryRiders } from "../human-ride/carryRiders";
import { isMount, prepareMount } from "../human-mount/prepareMount";
import { prepareRide } from "../human-ride/prepareRide";
import { prepareBearingCompress } from "../human-bearing/prepareBearingCompress";
import { preparePersonBearing } from "../human-bearing/preparePersonBearing";
import type { IRide } from "../human-ride/IRide";
import type { RideRoot } from "../human-ride/RideRoot";
import { prepareTrace } from "../human-trace/prepareTrace";
import { prepareHandContacts } from "../human-hand/prepareHandContacts";
import type { IPreparedGoals } from "../human-goals/IPreparedGoals";
import type { IGoalTrack } from "../human-goals/IGoalTrack";
import { prepareGoals } from "../human-goals/prepareGoals";
import { prepareFlights } from "../projectile-flight/prepareFlights";
import { preparePropFracture } from "./preparePropFracture";
import type { IRetainedProps } from "./retainedProps";
import { preparePerformanceReader } from "./preparePerformanceReader";
import { publishShape } from "./publishShape";
import { cloneSubjectSample } from "./cloneSubjectSample";
import { initialCustody } from "./initialCustody";

interface IBinding {
  readonly performers: readonly Reader.ISubject[];
  readonly plans: readonly ReturnType<typeof prepareRootTracks>[];
  readonly rigs: Rigs;
  readonly props: IRetainedProps;
  readonly station?: Parameters<typeof prepareCustody>[7];
  readonly pending: ReadonlySet<IHumanAction.Part>;
  readonly groups?: NonNullable<ReturnType<typeof prepareGroupContacts>["value"]>;
  readonly simulations: readonly Reader.ISimulation[];
  readonly recording: boolean;
  readonly domains: boolean;
  readonly request?: Pick<IAutoMovieCompilerRequest, "model" | "environment">;
  /** The measured body of a performer. Without one no limb can be helped by the rest of the body. */
  measured?(id: string): IBodyMaterial | null;
}

/** The bearings of one performer while the laws state them. */
type IBearings = { [K in keyof IBodySupports]: IBodySupports[K][number][] };

/** A performer without goals of its own is where its motion states. */
const stated: ApplyGoals = (_, owner) => ({ success: true, value: owner });

export function bindKinematicReader(
  snapshot: IPerformanceSnapshot,
  demand: Reader.IRequest,
  { performers, plans, rigs, props, pending, station, groups, simulations, recording, domains, request, measured }: IBinding,
): IAutoMovieResult<Reader, IAutoMovieCompilerFinding, null> {
  const { timing } = snapshot;
  const domainActors = new Set(snapshot.domainActors);
  const ids = new Set(domains ? timing.performers : demand.performers ?? timing.performers);
  const interval = demand.interval ?? timing.interval;
  const byId = new Map(performers.map(({ id }, index) => [id, index]));
  const order = domains ? undefined : demand.performers?.map((id) => byId.get(id)!);
  const custody = initialCustody(props, rigs, timing.interval);
  if (!custody.success) return custody;
  const offsets = groups?.offsets;
  type Fits = ReadonlyMap<string, ApplyGoals>;
  const subjectAt = (id: string, instant: Reader.IInstant, fits?: Fits) => {
    const index = byId.get(id);
    if (index === undefined) return undefined;
    return plans[index]!.sample(instant, offsets?.get(id), fits?.get(id) ?? stated, "subject");
  };
  const base = (id: string, instant: Reader.IInstant, fits?: Fits): Reader.ISubject | undefined => {
    const sample = subjectAt(id, instant, fits);
    return sample?.errors?.length ? undefined : sample?.subject;
  };
  const reference = (id: string, instant: Reader.IInstant): Reader.ISubject | null => base(id, instant) ?? null;
  // The face moves no bone. It joins the published sample alone.
  const faces = new Map<string, (second: number) => Omit<IAutoMovieMotionSample, "pose">>();
  for (const source of snapshot.faces ?? []) {
    const shifts = findGazeShifts(source, timing.interval, (instant) => reference(source.performer, instant));
    const face = prepareFace(source, timing.interval, shifts);
    if (!face.success) return face;
    faces.set(source.performer, face.value);
  }
  const seen = prepareFaceSeen(rigs, reference);
  const layered = new Map<string, Pick<prepareAdditions.IProps, "layers" | "led">>();
  for (const [performer, worn] of snapshot.additions ?? []) {
    const built = prepareHumanLayers({ performer, ...worn, seen, interval: timing.interval });
    if (!built.success) return built;
    if (!built.value.length) continue;
    if (!measured?.(performer))
      return motionFailure("motion.layer", "service", performer, "a measured human body",
        `The body of ${performer} has no measured mass to carry a layer.`, ["performers", performer, "layers"]);
    const carried = carryLayers(performer, built.value,
      new Set(rigs.get(performer)?.skeleton?.bones.map(({ bone }) => bone)));
    if (!carried.success) return carried;
    layered.set(performer, { layers: carried.value, led: worn.led });
  }
  function carrier(fits?: Fits): NonNullable<IRetainedProps["carrier"]> {
    return (id, site, instant, selected) => {
      const index = byId.get(id);
      if (index === undefined) return undefined;
      const subject = selected?.bones ? selected : base(id, instant, fits);
      if (!subject) return undefined;
      if (site === undefined) return selected?.root ?? subject.root;
      const rig = rigs.get(id);
      const local = rig && subject.bones && rigSite(rig, subject.bones, site, subject.motion?.pose.compression);
      if (local) return Rigid.prepareCompose(selected?.root ?? subject.root)(local);
      if (rig?.human) return undefined;
      const frame = subject.frames.find((item) => item.type === "site" && item.path.length === 1 && item.path[0] === site);
      return frame && { position: frame.world.translation, rotation: frame.world.rotation };
    };
  }
  const staged: IRetainedProps = { ...props, carrier: carrier() };
  const contacts = plans.flatMap((plan) => plan.contacts);
  const controlled = prepareCustody(snapshot, staged, rigs, custody.value, base, contacts, true, station);
  if (!controlled.success) return controlled;
  const held = controlled.value;
  // A rod between a hand and its plant has the joints that the hand gives it.
  const material: IRetainedProps = held.bends.size ? { ...staged, drives: props.drives?.bending?.bent(held.bends) } : staged;
  const bind = prepareLimbBinder(true);
  const grips = prepareGripGoals(held.arms, rigs, bind);
  if (!grips.success) return grips;
  contacts.push(...held.contacts);
  function carrying(custody: Reader["custody"], contacts: Reader["contacts"]) {
    return contacts.flatMap((contact, index) => {
      const { support, part, performer } = contact;
      if (contact.kind !== "grip" || support.kind !== "prop" || support.carries === false) return [];
      const site = part === "leftHand" ? "gripLeft" : part === "rightHand" ? "gripRight" : null;
      const attachment = custody.find((row) => row.carrier === performer && (row.site === site || row.site === contact.region) &&
        !row.moving && row.prop === support.subject && row.interval.start <= contact.start &&
        row.interval.end >= contact.end);
      return attachment ? [{ contact, index }] : [];
    });
  }
  /** How the hands hold their props: as the laws state it, then as the whole body has settled it. */
  let ledger: readonly Reader.ICustody[] = held.custody;
  /** The rigs that a reader keeps, with the weight that each body turns out to bear. */
  let retained: Rigs = rigs;
  const footfalls = plans.flatMap((plan) => plan.footfalls).filter((row) => ids.has(row.performer))
    .sort((a, b) => a.filmSecond - b.filmSecond);
  const terminal = timing.interval.end;
  const frameKey = (performer: string, type: string, path: readonly string[]): string =>
    `${performer.length}:${performer}:${type}:${path.map((p) => `${p.length}:${p}`).join("/")}`;
  const requested = new Set(demand.frames?.map((f) => frameKey(f.performer, f.type, f.path)));
  const keypoints = new Set(demand.keypoints);
  const shaped = new Set(demand.shapes);
  function prepareReader(fits: Fits, full: boolean, flights?: IPreparedFlights,
    catches?: ReadonlyMap<string, IInterceptPlan>, published: Reader["contacts"] = contacts): Reader {
    const custody: readonly Reader.ICustody[] = ledger;
    const gripContacts = carrying(custody, published);
    const complete = full || domains;
    const actors = complete ? undefined : order;
    const visible = actors && !groups ? [...new Set(actors)] : plans.map((_, index) => index);
    const projection = actors && !groups ? new Map(visible.map((id, i) => [id, i])) : undefined;
    const output = projection ? actors!.map((i) => projection.get(i)!) : actors;
    const interactions = flights
      ? [...timing.interactions, ...flights.interactions].sort((a, b) => a.filmSecond - b.filmSecond)
      : timing.interactions;
    const fracture = preparePropFracture(snapshot, interactions, request);
    return preparePerformanceReader({
      actions: timing.actions.filter((row) => complete || ids.has(row.performer)),
      events: timing.events.filter((event) => complete || ids.has(event.performer)),
      cues: timing.cues, interactions,
      footfalls, custody, contacts: published, simulations,
    }, complete ? timing.interval : interval, (instant) => {
      const { filmSecond, side } = instant;
      const left = side === "left" || (side === undefined && filmSecond === terminal);
      const visibleCount = visible.length;
      const sampled: ReturnType<(typeof plans)[number]["sample"]>[] = new Array(visibleCount);
      let hasErrors = false;
      for (let i = 0; i < visibleCount; ++i) {
        const plan = plans[visible[i]!]!;
        const row = plan.sample(instant, offsets?.get(plan.id), fits.get(plan.id) ?? stated,
          groups || shaped.has(plan.id) ? "full" : "subject");
        sampled[i] = row;
        if (row.errors?.length) hasErrors = true;
      }
      if (hasErrors) {
        const errors: IAutoMovieCompilerFinding[] = [];
        for (let i = 0; i < visibleCount; ++i) {
          const rowErrors = sampled[i]!.errors;
          if (rowErrors?.length) errors.push(...rowErrors);
        }
        return { success: false, value: null, errors };
      }
      const keepAllFrames = full || recording || !pending.size;
      function project(index: number): Reader.ISubject {
        const subject = sampled[index]!.subject;
        const { id, bones, root } = subject;
        const rig = rigs.get(id);
        const polygon = !full && rig && bones ? projectPolygon(rig, root, bones) : null;
        const frames = keepAllFrames ? subject.frames : subject.frames.filter((frame) =>
          (frame.type === "joint" && keypoints.has(id)) || requested.has(frameKey(id, frame.type, frame.path)));
        const keepBones = full || recording || domainActors.has(id) || keypoints.has(id);
        return cloneSubjectSample(subject, {
          polygon,
          frames,
          bones: keepBones ? bones : null,
          face: faces.get(id)?.(filmSecond),
        });
      }
      // The rigid custody law binds a constant prop-to-grip frame. Only
      // contacts active on this side have a displacement in the sample.
      const inHand: Reader.IGrip[] = [];
      for (let i = 0; i < gripContacts.length; ++i) {
        const { contact: { start, end }, index } = gripContacts[i]!;
        if (left ? start < filmSecond && filmSecond <= end : start <= filmSecond && filmSecond < end)
          inHand.push({ contact: index, displacement: {
            position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 },
          } });
      }
      const performersOut: Reader.ISubject[] = output
        ? new Array(output.length)
        : new Array(visibleCount);
      if (output) {
        for (let i = 0; i < output.length; ++i) performersOut[i] = project(output[i]!);
      } else {
        for (let i = 0; i < visibleCount; ++i) performersOut[i] = project(i);
      }
      const shapesOut: ReturnType<typeof publishShape>[] = [];
      if (shaped.size) {
        for (let i = 0; i < visibleCount; ++i) {
          const row = sampled[i]!;
          if (shaped.has(row.subject.id)) {
            for (let j = 0; j < row.shapes.length; ++j) shapesOut.push(publishShape(row.shapes[j]!));
          }
        }
      }
      return { success: true, value: {
        filmSecond, performers: performersOut,
        shapes: shapesOut,
        flights: flights?.read(instant) ?? [], inHand, effects: [],
        groupContacts: groups?.read(instant, sampled) ?? [],
      } };
    }, undefined, { ...material, terminal, fits,
      movements: (id) => complete || ids.has(id) ? plans[byId.get(id) ?? -1]?.movements : undefined,
      releases: flights?.releases,
      placed: catches ? (id, instant) => {
        for (const plan of catches.values()) {
          const pose = plan.placed(id, instant);
          if (pose) return pose;
        }
        return held.placed(id, instant);
      } : held.placed,
      carrier: carrier(fits),
      ...(fracture ? { fracture } : {}),
    }, undefined, rigs.size ? retained : undefined);
  }
  const arms: IGoalTrack[] = [...(held.goals ?? [])];
  // A supporting wrist cannot read a moving grip until its lead reach
  // has been bound. The base read that binds the reach precedes this fit.
  let activeGrips = grips.value;
  if (activeGrips.some((grip) => grip.follows) && timing.humans?.some(({ parts }) =>
    parts.some((part) => part.type === "reachArm")))
    activeGrips = activeGrips.filter((grip) => !grip.follows);
  const initial = prepareGoalFits(mergeGrips(activeGrips, arms), rigs, terminal, bind);
  if (!initial.success) return initial;
  /** @param prior The reader that places a prop whose way no fast path knows. */
  function context(fits: Fits, prior: () => Reader = () => prepareReader(fits, true)): IGoalContext {
    let whole: Reader | undefined;
    // A reference keeps the attachments that it was found with.
    const custody: readonly Reader.ICustody[] = ledger;
    const fittedCarrier = carrier(fits);
    const declarations = new Map(material.declarations.map((prop) => [prop.id, prop]));
    const resolvePropRoot = (id: string, instant: Reader.IInstant, seen: Set<string> = new Set()): ReturnType<typeof fittedCarrier> => {
      if (seen.has(id)) return undefined;
      seen.add(id);
      const decl = declarations.get(id);
      if (!decl || decl.tracks?.length) return undefined;
      const limit = instant.side === undefined && instant.filmSecond === terminal
        ? { filmSecond: terminal, side: "left" as const } : instant;
      const activeCustody = custody.find((row) => row.prop === id &&
        (limit.side === "left" ? row.interval.start < limit.filmSecond && limit.filmSecond <= row.interval.end
          : row.interval.start <= limit.filmSecond && limit.filmSecond < row.interval.end));
      if (activeCustody) {
        const anchor = byId.has(activeCustody.carrier)
          ? fittedCarrier(activeCustody.carrier, activeCustody.site, instant)
          : resolvePropSite(activeCustody.carrier, activeCustody.site, instant, seen);
        return anchor && Rigid.prepareCompose(anchor)(activeCustody.frame);
      }
      const placed = held.placed(id, limit);
      if (placed) return placed;
      if (decl.worn) {
        const anchor = fittedCarrier(decl.worn.subject, decl.worn.bone, instant);
        return anchor && Rigid.prepareCompose(anchor)(decl.worn.offset);
      }
      if (decl.mounted) {
        const anchor = resolvePropSite(decl.mounted.prop, decl.mounted.point, instant, seen);
        return anchor && Rigid.prepareCompose(anchor)(decl.mounted.offset);
      }
      if (decl.held || decl.mate) return undefined;
      return decl.frame;
    };
    const resolvePropSite = (id: string, site: string | undefined, instant: Reader.IInstant, seen: Set<string> = new Set()): ReturnType<typeof fittedCarrier> => {
      const root = resolvePropRoot(id, instant, seen);
      if (!root) return undefined;
      if (material.drives?.has(id)) return material.drives.at(id, site, instant, root);
      if (site === undefined) return root;
      const local = material.sites.get(id)?.get(site);
      return local && Rigid.prepareCompose(root)(local);
    };
    return {
      actors: new Set(byId.keys()), rigs, custody, grip: held.grip, regrip: held.regrip, terminal, handlebars: held.handlebars,
      declarations,
      driven: new Map(),
      base: (id, instant) => base(id, instant, fits),
      props: { ...material, placed: held.placed,
        carrier(id, site, instant, selected) {
          if (byId.has(id)) return fittedCarrier(id, site, instant, selected);
          const direct = resolvePropSite(id, site, instant);
          if (direct) return direct;
          whole ??= prior();
          const frame = whole.prop(id, instant, site);
          return frame.success ? frame.value : undefined;
        },
      },
    };
  }
  let fits = initial.value;

  const consumed = new Set<IHumanAction.Part>();
  /** What every law says about the bearings of a performer, beside the contacts. */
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
  function collect(result: IPreparedGoals): void {
    for (const [contact, terms] of result.terms ?? []) bearingsOf(contact.performer).terms.push({ contact, terms });
    for (const pin of result.pins ?? []) bearingsOf(pin.performer).pins.push(pin);
    for (const [id, loads] of result.loads ?? []) bearingsOf(id).loads.push(...loads);
    for (const part of result.consumed) consumed.add(part);
    if (result.contacts) contacts.push(...result.contacts);
    arms.push(...result.arms);
  }
  const roots = new Map<string, RideRoot[]>();
  function carry(ride: IRide) {
    collect(ride);
    for (const [id, spans] of ride.unbalanced) bearingsOf(id).unbalanced.push(...spans);
    for (const [id, root] of ride.roots) roots.set(id, [...roots.get(id) ?? [], root]);
    return refit();
  }
  function refit() {
    const combined = prepareGoalFits(mergeGrips(activeGrips, arms), rigs, terminal, bind);
    if (combined.success) fits = carryRiders(roots, rigs, combined.value);
    return combined;
  }
  const launched = timing.humans?.some(({ parts }) =>
    parts.some((part) => part.type === "custodyLaunch" || part.type === "custodyLoose"));
  const swing = launched && timing.humans?.some(({ parts }) =>
    parts.some((part) => part.type === "custodyLaunch" && part.props.swing));
  const traceEntry = (incoming: Fits) => (id: string, instant: Reader.IInstant) => {
    const sample = subjectAt(id, instant, incoming);
    return sample?.errors?.length
      ? { success: false as const, value: null, errors: sample.errors } : sample?.subject;
  };
  let locators: readonly IStrikeLocator[] = [];
  let release: NonNullable<ReturnType<typeof prepareRelease>["value"]> | undefined;
  if (pending.size || swing) {
    const mounted = new Map<string, Set<number>>();
    for (const action of timing.humans ?? []) if (action.parts.some((part) => isMount(action, part))) {
      const { performer, interval } = action.row;
      const exits = mounted.get(performer) ?? new Set<number>();
      exits.add(interval.end);
      mounted.set(performer, exits);
    }
    if (mounted.size) {
      const mount = prepareMount(snapshot, context(fits), contacts);
      if (!mount.success) return mount;
      const bound = carry(mount.value);
      if (!bound.success) return bound;
      footfalls.push(...mount.value.footfalls.filter((row) => ids.has(row.performer)));
      footfalls.sort((a, b) => a.filmSecond - b.filmSecond);
    }
    if (timing.humans?.some(({ parts }) => parts.some((part) => part.type === "ride" ||
        (part.type === "stand" && part.props.on !== undefined)))) {
      const ride = prepareRide(snapshot, context(fits), contacts, mounted, initial.value);
      if (!ride.success) return ride;
      const bound = carry(ride.value);
      if (!bound.success) return bound;
    }
    if (timing.humans?.some(({ parts }) => parts.some((part) => part.type === "bearPerson"))) {
      const bearing = preparePersonBearing(timing.humans, context(fits));
      if (!bearing.success) return bearing;
      const bound = carry(bearing.value);
      if (!bound.success) return bound;
    }
    const prior = prepareReader(fits, true);
    const before = context(fits, () => prior);
    if (swing) {
      // Yield passive carry tails on each releasing arm before sampling the
      // throw's base pose: releaseSwing owns [swing.start, swing.end], and
      // mergeGrips will truncate the passive carry tail at swing.start once
      // the swing track is collected.
      const swingYields: IGoalTrack[] = [];
      for (const { row, parts } of timing.humans ?? []) for (const part of parts) {
        if (part.type !== "custodyLaunch" || !part.props.swing) continue;
        const { swing: { start: opening }, sides, prop, from } = part.props;
        const start = row.instants.find((instant) => instant.name === opening)?.filmSecond;
        if (start === undefined) continue;
        for (const side of sides) {
          // A hand without a named prop swings what it holds. An empty one has no tail to yield.
          const own: string | undefined = from?.prop ?? prop ?? held.contacts.flatMap((contact) =>
            contact.performer === row.performer && contact.part === `${side}Hand` && contact.kind === "grip" &&
            contact.support.kind === "prop" && contact.start <= start && start < contact.end
              ? [contact.support.subject] : [])[0];
          if (own !== undefined) swingYields.push({
            performer: row.performer, action: row.action, limb: `${side}Arm`, held: own,
            start, end: start, at: () => ({ success: true, value: null }),
          });
        }
      }
      let releaseBefore = before;
      let releasePrior = prior;
      if (swingYields.length) {
        const trimmed = mergeGrips(activeGrips, swingYields).slice(0, -swingYields.length);
        const yielded = prepareGoalFits(mergeGrips(trimmed, arms), rigs, terminal, bind);
        if (!yielded.success) return yielded;
        const releaseFits = carryRiders(roots, rigs, yielded.value);
        const released = prepareReader(releaseFits, true);
        releasePrior = released;
        releaseBefore = context(releaseFits, () => released);
      }
      const result = prepareRelease(snapshot, releaseBefore, releasePrior);
      if (!result.success) return result;
      release = result.value;
      collect(release);
    }
    const strike = prepareStrike(snapshot, { ...before, traceEntry: traceEntry(fits) });
    if (!strike.success) return strike;
    locators = strike.value.locators;
    collect(strike.value);
    if (arms.length) {
      const combined = refit();
      if (!combined.success) return combined;
    }
    // A parry reads the incoming blade. A later take reads that fitted
    // parry, never its own moving grip or an unfinished opposing solve.
    const takes = new Set(timing.humans?.filter(({ parts }) => parts.some((part) =>
      (part.type === "entered" || part.type === "enteredStanding" || part.type === "standingEntry") &&
      part.props.require?.held?.some((item) => item.takenBy))));
    for (const take of takes.size ? [false, true] : [false]) {
      const active = takes.size ? { ...snapshot, timing: { ...timing,
        humans: timing.humans?.filter((action) => takes.has(action) === take) } } : snapshot;
      const current = fits === initial.value ? before : context(fits);
      const carriedDrives: { row: Reader.IAction; part: Extract<IHumanAction.Part, { type: "gripDrive" }> }[] = [];
      const goals = prepareGoals(active, current.props, rigs, performers, current.base, held.custody, locators,
        traceEntry(fits), carriedDrives, held);
      if (!goals.success) return goals;
      collect(goals.value);
      const attach = activeGrips !== grips.value && (take || !takes.size);
      if (attach) activeGrips = grips.value;
      if (attach || goals.value.arms.length) {
        const combined = refit();
        if (!combined.success) return combined;
      }
      // Bind the operating hand to the posed carrier, not to its entry
      // stance. The prior reader has no dependency on the operating arm.
      if (carriedDrives.length) {
        const carried = context(fits);
        for (const { row, part } of carriedDrives) {
          const result = prepareGripDrive(carried, new Map(), row, part.props);
          if (!result.success) return result;
          arms.push(result.value.arm);
          contacts.push(...result.value.contacts);
          consumed.add(part);
        }
        const combined = refit();
        if (!combined.success) return combined;
      }
    }
    const trace = prepareTrace(snapshot, context(fits), traceEntry(fits));
    if (!trace.success) return trace;
    collect(trace.value);
    if (trace.value.arms.length) {
      const combined = refit();
      if (!combined.success) return combined;
    }
  }
  /** Let the whole body answer for what the limbs of these goals cannot reach alone, and for these layers. */
  function settle(goals: Fits, performers: readonly string[], layers: typeof layered,
    supports: ReadonlyMap<string, IBodySupports>, ties: ICustodyPlan["ties"]) {
    return prepareBodyFits({ fits: goals, performers, layers, supports, ties, rigs, actions: timing.actions, contacts,
      interval: timing.interval, material: (id) => measured?.(id) ?? null,
      read: (id, instant) => base(id, instant, goals) ?? null });
  }
  const bodies = settle(fits, plans.flatMap(({ id, limbed }) => limbed ? [id] : []), layered, supports, held.ties);
  fits = bodies.fits;
  if ([...supports.values()].some(({ loads }) => loads.length))
    retained = new Map([...rigs].map(([id, rig]) => {
      const loads: readonly IBodyLoad[] = supports.get(id)?.loads ?? [];
      return [id, loads.length ? { ...rig, loads } : rig];
    }));
  // The hands have chosen how they hold. The props stay, so each is attached anew.
  const settled: Reader.ICustody[] = held.settle(bodies.turned);
  ledger = settled;
  if (pending.size || swing) {
    if (timing.humans?.some(({ parts }) => parts.some((part) => part.type === "bearingCompress"))) {
      const compressed = prepareBearingCompress(timing.humans, context(fits), fits, consumed);
      if (!compressed.success) return compressed;
      fits = compressed.value;
    }
  }
  const proof = locators.some((item) => item.taken) || timing.humans?.some(({ parts }) => parts.some((part) =>
    (part.type === "entered" || part.type === "enteredStanding" || part.type === "standingEntry") &&
    part.props.require?.held?.some((item) => item.takenBy)));
  const juggled: boolean = held.throws.length > 0;
  const prefix = launched || juggled || proof || held.attach ? prepareReader(fits, true) : undefined;
  if (held.attach && prefix) {
    const attached = held.attach(prefix, settled);
    if (!attached.success) return attached;
  }
  if (proof && prefix) {
    const taken = admitTaken(snapshot, prefix, locators);
    if (!taken.success) return taken;
  }
  const velocities = prefix && release?.fitted(prefix);
  if (velocities && !velocities.success) return velocities;
  const requests = timing.humans?.flatMap(({ intercept }) => intercept ? [intercept] : []) ?? [];
  const paired = launched && prefix && requests.length ? pairedReleases(timing.humans!, prefix, arms) : undefined;
  if (paired && !paired.success) return paired;
  const relays = paired?.value;
  const thrown = juggled && prefix ? bindJuggleThrows(held.throws, prefix) : undefined;
  if (thrown && !thrown.success) return thrown;
  const flight = (launched || juggled) && prefix ? prepareFlights(snapshot, prefix, request, velocities?.value,
    relays?.size ? [...relays.values()] : undefined, thrown?.value) : undefined;
  if (flight && !flight.success) return flight;
  let paths = flight?.value;
  if (timing.humans?.some(({ parts }) => parts.some((part) => part.type === "custodyStrike"))) {
    const incoming = paths || !prefix ? prepareReader(fits, true, paths) : prefix;
    const impacts = prepareImpacts(snapshot, incoming, request, locators);
    if (!impacts.success) return impacts;
    const a = paths, b = impacts.value;
    contacts.push(...b.contacts);
    paths = a ? {
      releases: new Map([...a.releases, ...b.releases]),
      launches: [...a.launches, ...b.launches],
      interactions: [...a.interactions, ...b.interactions].sort((x, y) => x.filmSecond - y.filmSecond),
      read: (instant) => [...a.read(instant), ...b.read(instant)],
    } : b;
  }
  if (!requests.length || snapshot.releaseOnly) return publish(undefined, contacts, []);
  const incoming = prepareReader(fits, true, paths);
  const catches = new Map<string, IInterceptPlan>();
  const receiving: IGoalTrack[] = [];
  const occupied = mergeGrips(grips.value, arms);
  const drops: IPreparedFlights[] = [];
  for (const reception of requests) {
    const relay = reception.release && relays?.get(reception.release.event.id);
    const binding = { ...reception, terminal: relay?.time ?? terminal };
    const plan = prepareIntercept(snapshot, incoming, binding, relay);
    if (!plan.success) return plan;
    const { prop, receiver } = reception.part.props;
    if (receiver.type === "surface" && reception.clock.secured < terminal) {
      const drop = prepareSurfaceDrop(snapshot, incoming, request, binding, plan.value);
      if (!drop.success) return drop;
      drops.push(drop.value);
    }
    if ([...catches.values()].some(({ custody }) => custody?.prop === prop &&
      reception.clock.caught < custody.interval.end && custody.interval.start < binding.terminal))
      return motionFailure("motion.intercept", "conflict", prop,
      "a unique receiving grip", "Another receiver already controls this prop.");
    for (const arm of plan.value.arms)
      if (occupied.some((other) => other.performer === arm.performer && other.limb === arm.limb &&
          other.start < (relay?.row.entry ?? arm.end) && arm.start < other.end))
        return motionFailure("motion.intercept", "conflict", arm.limb, "one active target per limb",
          "Another goal already controls the receiving arm.", [arm.performer, arm.action, arm.limb]);
    catches.set(`${reception.performer.length}:${reception.performer}:${reception.action.length}:${reception.action}:${reception.clock.caught}`, plan.value);
    receiving.push(...plan.value.arms);
  }
  if (drops.length) {
    if (paths) drops.unshift(paths);
    paths = {
      releases: new Map(drops.flatMap((batch) => [...batch.releases])),
      launches: drops.flatMap((batch) => batch.launches),
      interactions: drops.flatMap((batch) => batch.interactions).sort((a, b) => a.filmSecond - b.filmSecond),
      read: (instant) => drops.flatMap((batch) => batch.read(instant)),
    };
  }
  const received = prepareGoalFits(receiving, rigs, terminal, bind);
  if (!received.success) return received;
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
  fits = new Map([...fits, ...settle(caught, [], new Map(), kept,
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
  settled.push(...[...catches.values()].flatMap((plan) => plan.custody ?? []));
  return publish(catches, published, receiving);

  /** Close the hands on what the wrists have reached, and show the whole performance. */
  function publish(
    catches: ReadonlyMap<string, IInterceptPlan> | undefined,
    published: Reader.IContact[],
    received: readonly IGoalTrack[],
  ): IAutoMovieResult<Reader, IAutoMovieCompilerFinding, null> {
    const wrists: Fits = fits;
    const hand = prepareHandContacts(snapshot, {
      ...context(wrists, () => prepareReader(wrists, true, paths, catches, published)), traceEntry: traceEntry(wrists),
    }, { contacts: published, goals: mergeGrips(activeGrips, [...arms, ...received]) });
    if (!hand.success) return hand;
    published.push(...hand.value.contacts);
    for (const part of hand.value.consumed) consumed.add(part);
    if (hand.value.apply) fits = lay(hand.value.apply, hand.value.performers, fits);
    // Authored shapes come last: they lie over holds and idle fingers alike.
    const shapes = prepareFingerOverlay({ actions: timing.humans ?? [], contacts: published, rigs, interval: timing.interval });
    if (!shapes.success) return shapes;
    for (const part of shapes.value.consumed) consumed.add(part);
    fits = lay(shapes.value.apply, shapes.value.performers, fits);
    for (const part of pending) if (!consumed.has(part)) {
      const owner = timing.humans?.find((item) => item.parts.includes(part))?.row;
      return motionFailure("motion.goal", "service", part.type, "a registered target law",
        owner
          ? `Action ${owner.action} (${owner.program}) for ${owner.performer} has unbound goal part "${part.type}".`
          : `Goal part "${part.type}" has no admitted carrier binding.`,
        owner ? [owner.performer, owner.action, part.type] : [part.type]);
    }
    return { success: true, value: prepareReader(fits, false, paths, catches, published) };
  }

  /** Turn the fingers of these performers after everything that already moves them. */
  function lay(apply: ApplyGoals, performers: Iterable<string>, beneath: Fits): Fits {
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
}
