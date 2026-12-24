import { AutoMovieGeometryRigidTransform as Rigid } from "@automovie/geometry";
import type {
  IAutoMovieCompilerFinding,
  IAutoMovieCompilerRequest,
  IAutoMovieMotionSample,
  IAutoMovieResult,
  IAutoMoviePerformanceReader as Reader,
} from "@automovie/interface";

import type { prepareGroupContacts } from "../group-contacts/prepareGroupContacts";
import type { ApplyGoals } from "../human-action/ApplyGoals";
import type { IHumanAction } from "../human-action/IHumanAction";
import { mergeGrips } from "../human-action/mergeGrips";
import { prepareGoalFits } from "../human-action/prepareGoalFits";
import { prepareGripGoals } from "../human-action/prepareGripGoals";
import { prepareLimbBinder } from "../human-action/prepareLimbBinder";
import { admitTaken } from "../human-against/admitTaken";
import { prepareBearingCompress } from "../human-bearing/prepareBearingCompress";
import { preparePersonBearing } from "../human-bearing/preparePersonBearing";
import { prepareCustody } from "../human-custody/prepareCustody";
import { findGazeShifts } from "../human-face/findGazeShifts";
import { prepareFace } from "../human-face/prepareFace";
import type { IGoalContext } from "../human-goals/IGoalContext";
import type { IGoalTrack } from "../human-goals/IGoalTrack";
import type { IPreparedGoals } from "../human-goals/IPreparedGoals";
import { layTouchLeans } from "../human-goals/layTouchLeans";
import { prepareGoals } from "../human-goals/prepareGoals";
import { prepareTouchLeans } from "../human-goals/prepareTouchLeans";
import { prepareGripDrive } from "../human-hand/prepareGripDrive";
import { prepareHandContacts } from "../human-hand/prepareHandContacts";
import type { IInterceptPlan } from "../human-intercept/IInterceptPlan";
import { pairedReleases } from "../human-intercept/pairedReleases";
import { prepareIntercept } from "../human-intercept/prepareIntercept";
import { prepareSurfaceDrop } from "../human-intercept/prepareSurfaceDrop";
import { carryLayers } from "../human-layers/carryLayers";
import { layOver } from "../human-layers/layOver";
import { prepareAdditions } from "../human-layers/prepareAdditions";
import { prepareFaceSeen } from "../human-layers/prepareFaceSeen";
import { prepareFingerOverlay } from "../human-layers/prepareFingerOverlay";
import { prepareHeldLook } from "../human-layers/prepareHeldLook";
import { prepareHumanLayers } from "../human-layers/prepareHumanLayers";
import { wearLayers } from "../human-layers/wearLayers";
import { isMount, prepareMount } from "../human-mount/prepareMount";
import { prepareRelease } from "../human-release/prepareRelease";
import type { IRide } from "../human-ride/IRide";
import type { RideRoot } from "../human-ride/RideRoot";
import { prepareRide } from "../human-ride/prepareRide";
import { clampOfferedTracks } from "../human-strike/clampOfferedTracks";
import {
  prepareStrike,
  type IStrikeLocator,
} from "../human-strike/prepareStrike";
import { prepareTrace } from "../human-trace/prepareTrace";
import { prepareTraceRun } from "../human-trace/prepareTraceRun";
import { motionFailure } from "../motion/motionFailure";
import type { IPreparedFlights } from "../projectile-flight/IPreparedFlights";
import { prepareFlights } from "../projectile-flight/prepareFlights";
import { prepareImpacts } from "../projectile-impact/prepareImpacts";
import type { IPerformanceSnapshot } from "./IPerformanceSnapshot";
import { cloneSubjectSample } from "./cloneSubjectSample";
import { fitRiders } from "./fitRiders";
import { initialCustody } from "./initialCustody";
import { preparePerformanceReader } from "./preparePerformanceReader";
import { preparePropFracture } from "./preparePropFracture";
import type { prepareRootTracks } from "./prepareRootTracks";
import { publishShape } from "./publishShape";
import type { IRetainedProps } from "./retainedProps";
import { projectPolygon, rigSite, type Rigs } from "./retainedRigs";

export function bindKinematicReader(
  snapshot: IPerformanceSnapshot,
  demand: Reader.IRequest,
  { performers, plans, rigs, props, pending, station, groups, simulations, recording, domains, request, visit }: IBinding,
): IAutoMovieResult<Reader, IAutoMovieCompilerFinding, null> {
  const { timing } = snapshot;
  const domainActors = new Set(snapshot.domainActors);
  const ids = new Set(
    domains ? timing.performers : (demand.performers ?? timing.performers),
  );
  const interval = demand.interval ?? timing.interval;
  const byId = new Map(performers.map(({ id }, index) => [id, index]));
  const order = domains
    ? undefined
    : demand.performers?.map((id) => byId.get(id)!);
  const custody = initialCustody(props, rigs, timing.interval);
  if (!custody.success) return custody;
  const offsets = groups?.offsets;
  type Fits = ReadonlyMap<string, ApplyGoals>;
  const subjectAt = (id: string, instant: Reader.IInstant, fits?: Fits) => {
    const index = byId.get(id);
    if (index === undefined) return undefined;
    return plans[index]!.sample(
      instant,
      offsets?.get(id),
      fits?.get(id),
      "subject",
    );
  };
  const base = (
    id: string,
    instant: Reader.IInstant,
    fits?: Fits,
  ): Reader.ISubject | undefined => {
    const sample = subjectAt(id, instant, fits);
    return sample?.errors?.length ? undefined : sample?.subject;
  };
  const reference = (
    id: string,
    instant: Reader.IInstant,
  ): Reader.ISubject | null => base(id, instant) ??
    null;
  // The face moves no bone. It joins the published sample alone.
  const faces = new Map<string, (
    second: number,
  ) => Omit<IAutoMovieMotionSample, "pose">>();
  for (const source of snapshot.faces ?? []) {
    const shifts = findGazeShifts(source, timing.interval, (instant) =>
      reference(source.performer, instant),
    );
    const face = prepareFace(source, timing.interval, shifts);
    if (!face.success) return face;
    faces.set(source.performer, face.value);
  }
  const seen = prepareFaceSeen(rigs, reference);
  const layered = new Map<string, Pick<prepareAdditions.IProps, "layers" | "led">>();
  for (const [performer, worn] of snapshot.additions ?? []) {
    const built = prepareHumanLayers({
      performer,
      ...worn,
      seen,
      interval: timing.interval,
    });
    if (!built.success) return built;
    if (!built.value.length) continue;
    const carried = carryLayers(
      performer,
      built.value,
      new Set(rigs.get(performer)?.skeleton?.bones.map(({ bone }) => bone)),
    );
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
      const local = rig &&
        subject.bones &&
        rigSite(rig, subject.bones, site, subject.motion?.pose.compression);
      if (local)
        return Rigid.prepareCompose(selected?.root ?? subject.root)(local);
      if (rig?.human) return undefined;
      const frame = subject.frames.find(
        (item) => item.type === "site" && item.path.length === 1 && item.path[0] === site,
      );
      return frame &&
        { position: frame.world.translation, rotation: frame.world.rotation };
    };
  }
  const material = { ...props, carrier: carrier() };
  const contacts = plans.flatMap((plan) => plan.contacts);
  const controlled = prepareCustody(
    snapshot,
    material,
    rigs,
    custody.value,
    base,
    contacts,
    true,
    station,
    visit,
  );
  if (!controlled.success) return controlled;
  const held = controlled.value;
  const bind = prepareLimbBinder();
  const grips = prepareGripGoals(held.arms, rigs, bind);
  if (!grips.success) return grips;
  contacts.push(...held.contacts);
  function carrying(custody: Reader["custody"], contacts: Reader["contacts"]) {
    return contacts.flatMap((contact, index) => {
      const { support, part, performer } = contact;
      if (
        contact.kind !== "grip" || support.kind !== "prop" || support.carries === false
      )
        return [];
      const site = part === "leftHand" ? "gripLeft" : part === "rightHand" ? "gripRight" : null;
      const attachment = custody.find((row) => row.carrier === performer && (row.site === site || row.site === contact.region) &&
        !row.moving && row.prop === support.subject && row.interval.start <= contact.start &&
        row.interval.end >= contact.end);
      return attachment ? [{ contact, index }] : [];
    });
  }
  const gripsInHand = carrying(held.custody, contacts);
  const footfalls = plans.flatMap((plan) => plan.footfalls).filter((row) => ids.has(row.performer))
    .sort((a, b) => a.filmSecond - b.filmSecond);
  const terminal = timing.interval.end;
  const frameKey = (
    performer: string,
    type: string,
    path: readonly string[],
  ): string =>
    `${performer.length}:${performer}:${type}:${path.map((p) => `${p.length}:${p}`).join("/")}`;
  const requested = new Set(
    demand.frames?.map((f) => frameKey(f.performer, f.type, f.path)),
  );
  const keypoints = new Set(demand.keypoints);
  const shaped = new Set(demand.shapes);
  function prepareReader(fits: Fits, full: boolean, flights?: IPreparedFlights,
    catches?: ReadonlyMap<string, IInterceptPlan>, published: Reader["contacts"] = contacts): Reader {
    const custody = catches
      ? [
          ...held.custody,
          ...[...catches.values()].flatMap((item) => item.custody ?? []),
        ]
      : held.custody;
    const gripContacts = catches ? carrying(custody, published) : gripsInHand;
    const complete = full || domains;
    const actors = complete ? undefined : order;
    const visible = actors && !groups
      ? [...new Set(actors)]
      : plans.map((_, index) => index);
    const projection = actors && !groups
      ? new Map(visible.map((id, i) => [id, i]))
      : undefined;
    const output = projection ? actors!.map((i) => projection.get(i)!) : actors;
    const interactions = flights
      ? [...timing.interactions, ...flights.interactions].sort(
          (a, b) => a.filmSecond - b.filmSecond,
        )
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
        const row = plan.sample(instant, offsets?.get(plan.id), fits.get(plan.id),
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
        const frames = keepAllFrames ? subject.frames : subject.frames.filter((
          frame,
        ) =>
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
        if (
          left ? start < filmSecond && filmSecond <= end : start <= filmSecond && filmSecond < end
        )
          inHand.push({ contact: index, displacement: {
            position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 },
          } });
      }
      const performersOut: Reader.ISubject[] = output
        ? new Array(output.length)
        : new Array(visibleCount);
      if (output) {
        for (let i = 0; i < output.length; ++i)
          performersOut[i] = project(output[i]!);
      } else {
        for (let i = 0; i < visibleCount; ++i) performersOut[i] = project(i);
      }
      const shapesOut: ReturnType<typeof publishShape>[] = [];
      if (shaped.size) {
        for (let i = 0; i < visibleCount; ++i) {
          const row = sampled[i]!;
          if (shaped.has(row.subject.id)) {
            for (let j = 0; j < row.shapes.length; ++j)
              shapesOut.push(publishShape(row.shapes[j]!));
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
    }, undefined, rigs.size ? rigs : undefined);
  }
  const arms: IGoalTrack[] = [...(held.goals ?? [])];
  // A supporting wrist cannot read a moving grip until its lead reach
  // has been bound. The base read that binds the reach precedes this fit.
  let activeGrips = grips.value;
  if (activeGrips.some((grip) => grip.follows) && timing.humans?.some((
    { parts },
  ) =>
    parts.some((part) => part.type === "reachArm")))
    activeGrips = activeGrips.filter((grip) => !grip.follows);
  const initial = prepareGoalFits(
    mergeGrips(activeGrips, arms),
    rigs,
    terminal,
    bind,
  );
  if (!initial.success) return initial;
  function context(fits: Fits, prior?: Reader): IGoalContext {
    const fittedCarrier = carrier(fits);
    const declarations = new Map(
      material.declarations.map((prop) => [prop.id, prop]),
    );
    const resolvePropRoot = (
      id: string,
      instant: Reader.IInstant,
      seen: Set<string> = new Set(),
    ): ReturnType<typeof fittedCarrier> => {
      if (seen.has(id)) return undefined;
      seen.add(id);
      const decl = declarations.get(id);
      if (!decl || decl.tracks?.length) return undefined;
      const limit = instant.side === undefined && instant.filmSecond === terminal
        ? { filmSecond: terminal, side: "left" as const }
        : instant;
      const activeCustody = held.custody.find((row) => row.prop === id &&
        (limit.side === "left" ? row.interval.start < limit.filmSecond && limit.filmSecond <= row.interval.end
          : row.interval.start <= limit.filmSecond && limit.filmSecond < row.interval.end));
      if (activeCustody) {
        const anchor = byId.has(activeCustody.carrier)
          ? fittedCarrier(activeCustody.carrier, activeCustody.site, instant)
          : resolvePropSite(
              activeCustody.carrier,
              activeCustody.site,
              instant,
              seen,
            );
        return anchor && Rigid.prepareCompose(anchor)(activeCustody.frame);
      }
      const placed = held.placed(id, limit);
      if (placed) return placed;
      if (decl.worn) {
        const anchor = fittedCarrier(
          decl.worn.subject,
          decl.worn.bone,
          instant,
        );
        return anchor && Rigid.prepareCompose(anchor)(decl.worn.offset);
      }
      if (decl.mounted) {
        const anchor = resolvePropSite(
          decl.mounted.prop,
          decl.mounted.point,
          instant,
          seen,
        );
        return anchor && Rigid.prepareCompose(anchor)(decl.mounted.offset);
      }
      if (decl.held || decl.mate) return undefined;
      return decl.frame;
    };
    const resolvePropSite = (
      id: string,
      site: string | undefined,
      instant: Reader.IInstant,
      seen: Set<string> = new Set(),
    ): ReturnType<typeof fittedCarrier> => {
      const root = resolvePropRoot(id, instant, seen);
      if (!root) return undefined;
      if (material.drives?.has(id))
        return material.drives.at(id, site, instant, root);
      if (site === undefined) return root;
      const local = material.sites.get(id)?.get(site);
      return local && Rigid.prepareCompose(root)(local);
    };
    return {
      actors: new Set(byId.keys()),
      rigs,
      visit,
      custody: held.custody,
      terminal,
      handlebars: held.handlebars,
      declarations,
      driven: new Map(),
      base: (id, instant) => base(id, instant, fits),
      props: {
        ...material,
        placed: held.placed,
        carrier(id, site, instant, selected) {
          if (byId.has(id)) return fittedCarrier(id, site, instant, selected);
          const direct = resolvePropSite(id, site, instant);
          if (direct) return direct;
          prior ??= prepareReader(fits, true);
          const frame = prior.prop(id, instant, site);
          return frame.success ? frame.value : undefined;
        },
      },
    };
  }
  let fits = initial.value;

  const consumed = new Set<IHumanAction.Part>();
  function collect(result: IPreparedGoals): void {
    for (const part of result.consumed) consumed.add(part);
    if (result.contacts) contacts.push(...result.contacts);
    arms.push(...result.arms);
  }
  const roots = new Map<string, RideRoot[]>();
  let leans: Fits = new Map();
  function carry(ride: IRide) {
    collect(ride);
    for (const [id, root] of ride.roots)
      roots.set(id, [...roots.get(id) ?? [], root]);
    return refit();
  }
  function refit() {
    visit?.(undefined);
    const combined = prepareGoalFits(
      mergeGrips(activeGrips, arms),
      rigs,
      terminal,
      bind,
    );
    if (combined.success)
      fits = fitRiders(roots, rigs, layTouchLeans(leans, combined.value));
    return combined;
  }
  const launched = timing.humans?.some(({ parts }) =>
    parts.some(
      (part) => part.type === "custodyLaunch" || part.type === "custodyLoose",
    ),
  );
  const swing = launched && timing.humans?.some(({ parts }) =>
    parts.some((part) => part.type === "custodyLaunch" && part.props.swing));
  let locators: readonly IStrikeLocator[] = [];
  let release: NonNullable<ReturnType<typeof prepareRelease>["value"]> | undefined;
  if (pending.size || swing) {
    const mounted = new Map<string, Set<number>>();
    for (const action of timing.humans ??
      []) if (
      action.parts.some((part) => isMount(action, part))
    ) {
      const { performer, interval } = action.row;
      const exits = mounted.get(performer) ?? new Set<number>();
      exits.add(interval.end);
      mounted.set(performer, exits);
    }
    if (mounted.size) {
      const mount = prepareMount(
        snapshot,
        context(fits, prepareReader(fits, true)),
        contacts,
      );
      if (!mount.success) return mount;
      const bound = carry(mount.value);
      if (!bound.success) return bound;
      footfalls.push(
        ...mount.value.footfalls.filter((row) => ids.has(row.performer)),
      );
      footfalls.sort((a, b) => a.filmSecond - b.filmSecond);
    }
    if (timing.humans?.some(({ parts }) => parts.some((part) => part.type === "ride" ||
        (part.type === "stand" && part.props.on !== undefined)))) {
      const ride = prepareRide(
        snapshot,
        context(fits, prepareReader(fits, true)),
        contacts,
        mounted,
        initial.value,
      );
      if (!ride.success) return ride;
      const bound = carry(ride.value);
      if (!bound.success) return bound;
    }
    const prior = prepareReader(fits, true);
    const before = context(fits, prior);
    if (swing) {
      // Yield passive carry tails on each releasing arm before sampling the
      // throw's base pose: releaseSwing owns [swing.start, swing.end], and
      // mergeGrips will truncate the passive carry tail at swing.start once
      // the swing track is collected.
      const swingYields: IGoalTrack[] = [];
      for (const { row, parts } of timing.humans ??
        []) for (
        const part of
        parts
      ) {
        if (part.type !== "custodyLaunch" || !part.props.swing || part.props.prop === undefined ||
            part.props.sides.length !== 1) continue;
        const side = part.props.sides[0]!;
        const start = row.instants.find(
          (instant) => instant.name === part.props.swing!.start,
        )?.filmSecond;
        if (start === undefined) continue;
        swingYields.push({
          performer: row.performer,
          action: row.action,
          limb: `${side}Arm`,
          held: part.props.prop,
          start,
          end: start,
          at: () => ({ success: true, value: null }),
        });
      }
      let releaseBefore = before;
      let releasePrior = prior;
      if (swingYields.length) {
        const trimmed = mergeGrips(activeGrips, swingYields).slice(
          0,
          -swingYields.length,
        );
        const yielded = prepareGoalFits(
          mergeGrips(trimmed, arms),
          rigs,
          terminal,
          bind,
        );
        if (!yielded.success) return yielded;
        const releaseFits = fitRiders(roots, rigs, yielded.value);
        releasePrior = prepareReader(releaseFits, true);
        releaseBefore = context(releaseFits, releasePrior);
      }
      const result = prepareRelease(snapshot, releaseBefore, releasePrior);
      if (!result.success) return result;
      release = result.value;
      collect(release);
    }
    const traceEntry = (incoming: Fits) => (
      id: string,
      instant: Reader.IInstant,
    ) => {
      const sample = subjectAt(id, instant, incoming);
      return sample?.errors?.length
        ? { success: false as const, value: null, errors: sample.errors }
        : sample?.subject;
    };
    visit?.(undefined);
    const strike = prepareStrike(snapshot, {
      ...before,
      traceEntry: traceEntry(fits),
    });
    if (!strike.success) return strike;
    locators = strike.value.locators;
    collect(strike.value);
    if (arms.length) {
      const combined = refit();
      if (!combined.success) return combined;
    }
    // The arms of a touch start from shoulders that have leaned as far as it needs.
    if (
      timing.humans?.some(({ parts }) =>
        parts.some((part) => part.type === "meetingLink"),
      )
    ) {
      leans = prepareTouchLeans(context(fits), timing.humans, contacts, roots);
      const combined = leans.size ? refit() : null;
      if (combined && !combined.success) return combined;
    }
    // A parry reads the incoming blade. A later take reads that fitted
    // parry, never its own moving grip or an unfinished opposing solve.
    const takes = new Set(timing.humans?.filter(({ parts }) => parts.some((
      part,
    ) =>
      (part.type === "entered" || part.type === "enteredStanding" || part.type === "standingEntry") &&
      part.props.require?.held?.some((item) => item.takenBy))));
    for (const take of takes.size ? [false, true] : [false]) {
      const active = takes.size
        ? {
            ...snapshot,
            timing: {
              ...timing,
              humans: timing.humans?.filter(
                (action) => takes.has(action) === take,
              ),
            },
          }
        : snapshot;
      const current = fits === initial.value
        ? before
        : context(fits, prepareReader(fits, true));
      const carriedDrives: { row: Reader.IAction; part: Extract<IHumanAction.Part, { type: "gripDrive" }> }[] = [];
      const goals = prepareGoals(
        active,
        current.props,
        rigs,
        performers,
        current.base,
        held.custody,
        locators,
        traceEntry(fits),
        carriedDrives,
        held.refineInitialGrip,
        held.solvedSpins,
        visit,
      );
      if (!goals.success) return goals;
      collect({
        ...goals.value,
        arms: clampOfferedTracks(active, current, goals.value.arms),
      });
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
          visit?.(row);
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
    const traces = timing.humans?.filter(({ parts }) => parts.some((part) => part.type === "traceAlong"))
      .sort((a, b) => a.row.entry - b.row.entry) ?? [];
    const run = traces.length > 1 && prepareTraceRun(traces, context(fits), (
      span,
    ) => {
      const bound = prepareGoalFits(mergeGrips(grips.value, [...arms, span]), rigs, terminal, bind);
      if (!bound.success) return undefined;
      const incoming = fitRiders(roots, rigs, layTouchLeans(leans, bound.value));
      return traceEntry(incoming);
    }, traceEntry(fits));
    if (run) {
      if (!run.success) return run;
      collect(run.value);
      const combined = refit();
      if (!combined.success) return combined;
    } else for (const action of traces) {
      const trace = prepareTrace(
        { ...snapshot, timing: { ...timing, humans: [action] } },
        context(fits),
        traceEntry(fits),
      );
      if (!trace.success) return trace;
      collect(trace.value);
      if (trace.value.arms.length) {
        const combined = refit();
        if (!combined.success) return combined;
      }
    }
    const fingers = new Set<string>();
    for (const { row, parts } of timing.humans ?? [])
      if (parts.some((part) => part.type === "handFasten" ? consumed.has(part) :
          (part.type === "handClose" || part.type === "handSequence" || part.type === "handDriveHeld" ||
           (part.type === "pressSites" && part.props.arms === "kept")) && pending.has(part) && !consumed.has(part)))
        fingers.add(row.performer);
    if (fingers.size) {
      const wrists = fits;
      const hand = prepareHandContacts(snapshot, {
        ...context(wrists, prepareReader(wrists, true)),
        traceEntry: traceEntry(wrists),
      });
      if (!hand.success) return hand;
      contacts.push(...hand.value.contacts);
      for (const part of hand.value.consumed) consumed.add(part);
      const apply = hand.value.apply;
      if (apply) {
        const overlay = new Map(wrists);
        for (const id of fingers) {
          const wrist = wrists.get(id);
          overlay.set(id, (instant, actor) => {
            const posed = wrist?.(instant, actor);
            if (posed && !posed.success) return posed;
            return apply(instant, posed?.value ?? actor);
          });
        }
        fits = overlay;
      }
    }
    if (
      timing.humans?.some(({ parts }) =>
        parts.some((part) => part.type === "bearPerson"),
      )
    ) {
      const bearing = preparePersonBearing(
        timing.humans,
        context(fits),
        fits,
        contacts,
        consumed,
      );
      if (!bearing.success) return bearing;
      fits = bearing.value;
    }
    if (
      timing.humans?.some(({ parts }) =>
        parts.some((part) => part.type === "bearingCompress"),
      )
    ) {
      const compressed = prepareBearingCompress(
        timing.humans,
        context(fits),
        fits,
        consumed,
      );
      if (!compressed.success) return compressed;
      fits = compressed.value;
    }
    for (const part of pending) if (
      !consumed.has(part) &&
      part.type !== "lookAt" &&
      part.type !== "fingerOverlay"
    ) {
      const owner = timing.humans?.find((item) =>
        item.parts.includes(part),
      )?.row;
      visit?.(owner);
      return motionFailure(
        "motion.goal",
        "service",
        part.type,
        "a registered target law",
        owner
          ? `Action ${owner.action} (${owner.program}) for ${owner.performer} has unbound goal part "${part.type}".`
          : `Goal part "${part.type}" has no admitted carrier binding.`,
        owner ? [owner.performer, owner.action, part.type] : [part.type],
      );
    }
  }
  visit?.(undefined);
  const proof = locators.some((item) => item.taken) || timing.humans?.some((
    { parts },
  ) => parts.some((
    part,
  ) =>
    (part.type === "entered" || part.type === "enteredStanding" || part.type === "standingEntry") &&
    part.props.require?.held?.some((item) => item.takenBy)));
  const prefix = launched || proof || held.attach
    ? prepareReader(fits, true)
    : undefined;
  if (held.attach && prefix) {
    const attached = held.attach(prefix);
    if (!attached.success) return attached;
  }
  if (proof && prefix) {
    const taken = admitTaken(snapshot, prefix, locators, visit);
    if (!taken.success) return taken;
  }
  const velocities = prefix && release?.fitted(prefix);
  if (velocities && !velocities.success) return velocities;
  visit?.(undefined);
  const requests = timing.humans?.flatMap(({ intercept }) => intercept ? [intercept] : []) ??
    [];
  const paired = launched && prefix && requests.length
    ? pairedReleases(timing.humans!, prefix, arms, visit)
    : undefined;
  if (paired && !paired.success) return paired;
  const relays = paired?.value;
  const flight = launched && prefix
    ? prepareFlights(
        snapshot,
        prefix,
        request,
        velocities?.value,
        relays?.size ? [...relays.values()] : undefined,
        visit,
      )
    : undefined;
  if (flight && !flight.success) return flight;
  let paths = flight?.value;
  if (
    timing.humans?.some(({ parts }) =>
      parts.some((part) => part.type === "custodyStrike"),
    )
  ) {
    const incoming = paths || !prefix
      ? prepareReader(fits, true, paths)
      : prefix;
    const impacts = prepareImpacts(
      snapshot,
      incoming,
      request,
      locators,
      visit,
    );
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
  /** Lay what turns joints over the settled bodies and asks nothing of them: finger shapes, then the gaze at what they carry. */
  function finish(under: Fits, published: readonly Reader.IContact[], catches?: ReadonlyMap<string, IInterceptPlan>):
  IAutoMovieResult<Fits, IAutoMovieCompilerFinding, null> {
    visit?.(undefined);
    let worn = wear(under, published);
    if (
      !timing.humans ||
      ![...pending].some(({ type }) => type === "lookAt" || type === "fingerOverlay")
    )
      return { success: true, value: worn };
    const shapes = prepareFingerOverlay({
      actions: timing.humans,
      contacts: published,
      rigs,
      interval: timing.interval,
    });
    if (!shapes.success) return shapes;
    worn = layOver(worn, shapes.value.performers, shapes.value.apply);
    const settled = worn;
    const looked = prepareHeldLook({
      actions: timing.humans,
      pending,
      rigs,
      settled: (id, instant) => base(id, instant, settled),
      carrier: context(settled, prepareReader(settled, true, paths, catches, [...published])).props.carrier!,
    });
    const [refusal] = looked.refusals;
    if (refusal) {
      visit?.(timing.humans.find(({ row }) => row.performer === refusal.performer && row.action === refusal.action &&
        row.entry === refusal.entry)?.row);
      return { success: false, value: null, errors: [...refusal.errors] };
    }
    return {
      success: true,
      value: layOver(worn, looked.value.performers, looked.value.apply),
    };
  }
  /** Lay the breath, the unrest and the carriage of the performers over what the actions made of them. */
  function wear(under: Fits, published: readonly Reader.IContact[]): Fits {
    if (!layered.size) return under;
    const worn = new Map(under);
    for (const [id, props] of layered) {
      const own = published.filter(({ performer }) => performer === id);
      const added = prepareAdditions({ ...props, contacts: own,
        events: [...own.flatMap(({ start, end }) => [start, end]), ...timing.actions.flatMap((
          row,
        ) =>
          row.performer === id ? [row.interval.start, row.interval.end, ...row.instants.map((
            { filmSecond },
          ) => filmSecond)] : [])],
        read: (instant) => base(id, instant, under) ?? null });
      if (added)
        worn.set(id, wearLayers({ rig: rigs.get(id)!, added, contacts: own, under: under.get(id), terminal, fit: bind }));
    }
    return worn;
  }
  if (!requests.length || snapshot.releaseOnly) {
    const finished = finish(fits, contacts);
    return finished.success
      ? { success: true, value: prepareReader(finished.value, false, paths) }
      : finished;
  }
  const incoming = prepareReader(fits, true, paths);
  const catches = new Map<string, IInterceptPlan>();
  const receiving: IGoalTrack[] = [];
  const occupied = mergeGrips(grips.value, arms);
  const drops: IPreparedFlights[] = [];
  for (const reception of requests) {
    const relay = reception.release && relays?.get(reception.release.event.id);
    visit?.(
      timing.humans?.find(({ intercept }) => intercept === reception)?.row,
    );
    const binding = { ...reception, terminal: relay?.time ?? terminal };
    const plan = prepareIntercept(snapshot, incoming, binding, relay);
    if (!plan.success) return plan;
    const { prop, receiver } = reception.part.props;
    if (receiver.type === "surface" && reception.clock.secured < terminal) {
      const drop = prepareSurfaceDrop(
        snapshot,
        incoming,
        request,
        binding,
        plan.value,
      );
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
    catches.set(
      `${reception.performer.length}:${reception.performer}:${reception.action.length}:${reception.action}:${reception.clock.caught}`,
      plan.value,
    );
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
  visit?.(undefined);
  const received = prepareGoalFits(receiving, rigs, terminal, bind);
  if (!received.success) return received;
  const combined = new Map(fits);
  for (const [id, apply] of received.value) {
    const previous = fits.get(id);
    const passing = relays &&
      [...relays.values()].filter((item) => item.row.performer === id);
    combined.set(id, (instant, actor) => {
      // Both incoming wrists keep ownership until the release's left limit.
      // The original keyed follow-through owns the stroke on the right.
      if (passing?.some(({ row, time }) => instant.side === "left"
        ? row.entry < instant.filmSecond && instant.filmSecond <= time
        : row.entry <= instant.filmSecond && instant.filmSecond < time)) return apply(instant, actor);
      const before = previous?.(instant, actor);
      if (before && !before.success) return before;
      return apply(instant, before?.value ?? actor);
    });
  }
  // Custody survives the catch. The public contact ledger belongs to the
  // base action active on each interval, including later settled actions.
  const published = [...contacts];
  for (const plan of catches.values()) for (const contact of plan.contacts)
    for (const row of timing.actions) {
      if (row.performer !== contact.performer || row.overlay !== null) continue;
      const start = Math.max(row.interval.start, contact.start);
      const end = Math.min(row.interval.end, contact.end);
      if (start < end)
        published.push({ ...contact, action: row.action, start, end });
    }
  const finished = finish(combined, published, catches);
  return finished.success
    ? {
        success: true,
        value: prepareReader(finished.value, false, paths, catches, published),
      }
    : finished;
}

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
  /** Told which action a law binds next, so that a failure can be laid to it. */
  readonly visit?: IGoalContext["visit"];
}
