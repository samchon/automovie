import {
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieCompilerEnvironment,
  IAutoMovieCompilerFinding,
  IAutoMovieCompilerRequest,
  IAutoMovieEnvironment,
  IAutoMovieEnvironmentCollisionShape,
  IAutoMovieModelPublication,
  IAutoMovieResult,
  IAutoMovieRigidTransform,
  IAutoMovieCompilerModel as Model,
  IAutoMovieCompilerMotion as Motion,
  IAutoMovieMotionMoved as Moved,
  IAutoMoviePerformanceReader as Reader,
} from "@automovie/interface";

import { prepareGroupContacts } from "../group-contacts/prepareGroupContacts";
import type { IHumanAction } from "../human-action/IHumanAction";
import { prepareGazeDwell } from "../human-action/prepareGazeDwell";
import { prepareHumanTracks } from "../human-action/prepareHumanTracks";
import { prepareKeepClear } from "../human-clearance/prepareKeepClear";
import { prepareDrives } from "../human-drive/prepareDrives";
import type { IBearingCourse } from "../human-support/IBearingCourse";
import { motionFailure } from "../motion/motionFailure";
import type { installReplay } from "../playback/installReplay";
import { prepareDomains } from "../playback/prepareDomains";
import { withoutValue } from "../query-answer/withoutValue";
import type { IPerformanceSnapshot } from "./IPerformanceSnapshot";
import type { ISolvedPerformance } from "./ISolvedPerformance";
import { MotionEnvelope } from "./MotionEnvelope";
import { bindSoundActions } from "./bindSoundActions";
import { gazeProjection } from "./gazeProjection";
import { lookOrder } from "./lookOrder";
import { preparationSpan } from "./preparationSpan";
import { prepareEntityTracks } from "./prepareEntityTracks";
import { preparePropSites } from "./preparePropSites";
import { prepareRootTracks } from "./prepareRootTracks";
import { prepareSubject } from "./prepareSubject";
import { retainedMotion } from "./retainedMotion";
import { retainedPropsOf, type IRetainedProps } from "./retainedProps";
import { rigSite, type IRig } from "./retainedRigs";
import { selectWindow } from "./selectWindow";

export function bindPerformance(
  request: IAutoMovieCompilerRequest,
  snapshot: IPerformanceSnapshot,
  demand: Reader.IRequest,
  recording: boolean = false,
  replay?: ReturnType<typeof installReplay>,
  notes?: Motion.IPlacedError[],
  precomputed?: bindPerformance.IPrecomputed,
): IAutoMovieResult<Reader, IAutoMovieCompilerFinding, Reader | null> {
  const solved = bindPerformance.solve(
    request,
    snapshot,
    demand,
    recording,
    replay,
    precomputed,
  );
  if (!solved.success) return solved;
  if (notes && solved.value.notes.length) notes.push(...solved.value.notes);
  const { reader, errors, travelErrors, end, hasDomains, hasPassages } = solved.value;
  const effectiveErrors = notes ? errors : [...errors, ...travelErrors];
  const interval: Reader["interval"] = demand.interval ??
    snapshot.timing.interval;
  if (end < interval.start)
    return { success: false, value: null, errors: [...effectiveErrors] };
  const limited = end < interval.end
    ? { ...demand, interval: { start: interval.start, end } }
    : demand;
  const window = hasDomains || hasPassages || limited !== demand
    ? selectWindow(reader, limited, !recording, hasPassages)
    : { success: true as const, value: reader };
  if (!window.value) return window;
  const blocked = notes?.some((note) => note.severity === "error") ?? false;
  return effectiveErrors.length || blocked
    ? { success: false, errors: [...effectiveErrors], value: window.value }
    : window;
}

export namespace bindPerformance {
  export interface IPrecomputedSubject {
    readonly subject: Reader.ISubject;
    readonly rig?: IRig;
    readonly shapes: readonly IAutoMovieEnvironmentCollisionShape[];
    readonly model: Model.ISource | IAutoMovieModelPublication;
  }

  export interface IPrecomputedTracks {
    readonly tracks: readonly { readonly body: Moved.IBody; readonly stop: number; readonly action: string }[];
    readonly animation: NonNullable<ReturnType<typeof prepareHumanTracks>["value"]>;
    readonly pendingKeys: readonly string[];
    readonly peaks: readonly { readonly occurrenceKey: string; readonly event: Reader.IEvent }[];
    readonly bearingCourseEntries?: readonly (readonly [string, IBearingCourse])[];
  }

  export interface IPrecomputed {
    readonly subjects: ReadonlyMap<string, IPrecomputedSubject>;
    readonly props: IRetainedProps;
    readonly drives: NonNullable<ReturnType<typeof prepareDrives>["value"]>;
    readonly pinchesByKey?: ReadonlyMap<string, readonly IHumanAction.Part[]>;
    readonly tracks: ReadonlyMap<string, IPrecomputedTracks>;
    readonly digest: (value: unknown) => string;
  }

  export function solve(
    request: IAutoMovieCompilerRequest,
    snapshot: IPerformanceSnapshot,
    demand: Reader.IRequest,
    recording: boolean = false,
    replay?: ReturnType<typeof installReplay>,
    precomputed?: IPrecomputed,
  ): IAutoMovieResult<ISolvedPerformance, IAutoMovieCompilerFinding, null> {
    const { timing, environment, selection } = snapshot;
    const interval: Reader["interval"] = demand.interval ?? timing.interval;
    if (
    !(interval.start >= timing.interval.start &&
    interval.end <= timing.interval.end &&
    interval.end >= interval.start)
  )
    return motionFailure("motion.window", "range", null,
      "an interval covered by the performance", "The requested interval is outside playback.");
    let placements: readonly IAutoMovieEnvironment.IPlacement[] = [];
    if (
    !precomputed &&
    environment &&
    snapshot.performers.some((p) => p.source.type === "placement")
  ) {
      const compiled: ReturnType<IAutoMovieCompilerEnvironment["compile"]> = request.environment.compile(
        {
          target: "environment",
          id: environment.id,
          scope: environment.type === "reference"
            ? environment.scope
            : [
                ...(selection.scope ?? []),
                { type: "performance", id: selection.id },
              ],
        },
      );
      if (!compiled.success) return withoutValue(compiled);
      placements = compiled.value.placements;
    }
    const domains = snapshot.simulations.some((row) => row.kind !== "kinematic") ||
    snapshot.forces.length !== 0 || snapshot.props.some((row) => row.soft);
    const passages = snapshot.releaseOnly
    ? []
    : (timing.humans?.filter((action) => action.parts.some((part) => part.type === "keepClear")) ?? []);
    const extra = new Set(demand.shapes);
    for (const action of passages) {
      extra.add(action.row.performer);
      for (const part of action.parts) if (part.type === "keepClear" && part.props.obstacle.type === "entity" &&
        timing.performers.includes(part.props.obstacle.entity)) extra.add(part.props.obstacle.entity);
    }
    const needed = passages.length ? { ...demand, shapes: [...extra] } : demand;
    const domainActors = new Set(snapshot.domainActors);
    const performers: Reader.ISubject[] = [];
    const rigs = new Map<string, IRig>();
    const shapes: IAutoMovieEnvironmentCollisionShape[] = [];
    const subjectsMap = new Map<string, IPrecomputedSubject>();
    const used: Set<string> = new Set();
    for (const row of snapshot.performers) {
      if (row.source.type === "placement") {
        const identity: string = `${row.source.path.length}:${row.source.path.map((s) => `${s.length}:${s}`).join("")}|${row.source.iterations.join(",")}`;
        if (used.has(identity)) return motionFailure("motion.entry", "duplicate", row.id,
        "one controller per placement", "Two performers control the same placed instance.");
        used.add(identity);
      }
      const cached = precomputed?.subjects.get(row.id);
      if (cached) {
        if (cached.rig) rigs.set(row.id, cached.rig);
        performers.push(cached.subject);
        shapes.push(...cached.shapes);
        subjectsMap.set(row.id, cached);
        continue;
      }
      const prepared = preparationSpan(
        "subjectBinding",
        row.id,
        () =>
          prepareSubject(
            request,
            snapshot,
            row,
            needed,
            placements,
            recording || domainActors.has(row.id),
          ),
        request,
      );
      if (!prepared.success) return prepared;
      if (prepared.value.rig) rigs.set(row.id, prepared.value.rig);
      performers.push(prepared.value.subject);
      shapes.push(...prepared.value.shapes);
      subjectsMap.set(row.id, prepared.value);
    }
    const simulations: Reader.ISimulation[] = [];
    for (const [i, window] of snapshot.simulations.entries()) {
      const duration: number = window.end - window.start;
      if (window.kind === "kinematic") {
        if (
        !(window.start >= 0 &&
        duration > 0 &&
        window.end <= timing.interval.end)
      )
        return motionFailure("motion.simulate", "timing", i, "a covered kinematic interval",
          "The kinematic interval is outside the performance.", ["simulations", i]);
        simulations.push({ window, duration });
        continue;
      }
    }
    const props = precomputed
      ? { success: true as const, value: precomputed.props }
      : preparePropSites(request, snapshot);
    if (!props.success) return props;
    const drive = precomputed
      ? { success: true as const, value: precomputed.drives }
      : prepareDrives(snapshot, request, props.value);
    if (!drive.success) return drive;
    const drives = drive.value;
    const actorAffordances = new Map(
      [...rigs].flatMap(([id, rig]) =>
        rig.affordances ? [[id, rig.affordances] as const] : [],
      ),
    );
    const bearingCourses = props.value.bearingCourses
      ? new Map(props.value.bearingCourses)
      : undefined;
    const retained = {
      ...props.value,
      ...(bearingCourses ? { bearingCourses } : {}),
      drives,
      actorAffordances,
    };
    const { pinches } = drives;
    const pinchesByKey = precomputed?.pinchesByKey;
  // The mechanism binds the two strokes once. Both hands keep their grip
  // until the end, even though the pin and pull run on different clocks.
    const humans = pinchesByKey?.size && precomputed
    ? timing.humans?.map((action) => {
      const expanded = action.parts.flatMap((part, partIndex) =>
        pinchesByKey.get(precomputed.digest([action.row.performer, action.row.action, action.row.occurrence, partIndex])) ?? [part]);
      return expanded.length !== action.parts.length || expanded.some((p, i) => p !== action.parts[i])
        ? { ...action, parts: expanded } : action;
    })
    : pinches.size ? timing.humans?.map((action) =>
      action.parts.some((part) => pinches.has(part))
        ? { ...action, parts: action.parts.flatMap((part) => pinches.get(part) ?? [part]) }
        : action) : timing.humans;
  // A target-dependent peak becomes known only when the posed chain is fitted.
    const peaks = new Map<Reader.IAction["occurrence"], Reader.IEvent[]>();
    function publish(row: Reader.IAction, instant: Reader.IAnchor): void {
      if (instant.filmSecond > row.interval.end) return;
      const { performer, action: anchor, occurrence } = row;
      const events = peaks.get(occurrence) ?? [];
      events.push({ ...instant, performer, anchor, occurrence });
      peaks.set(occurrence, events);
    }
    for (const p of props.value.declarations) if (
    p.tracks?.length &&
    drives.has(p.id)
  )
    return motionFailure("motion.drive", "service", p.id, "one composed articulation timeline",
      "Self-driven tracks and placed drives cannot be resolved independently.");
    const fixed = new Map<string, IAutoMovieRigidTransform>();
    const seatStations = props.value.seatStations;
    const seatFrames = seatStations
      ? new Map<string, IAutoMovieRigidTransform>()
      : undefined;
    for (let i = 0; i < props.value.declarations.length; ++i) {
      const p = props.value.declarations[i]!;
      if (drives.has(p.id) || p.tracks?.length || p.soft || p.softSpan)
        continue;
      if (p.fixed) fixed.set(p.id, p.frame);
      else if (seatFrames && seatStations?.has(p.id))
      seatFrames.set(p.id, p.frame);
    }
    const sites = props.value.sites;
    const sources = new Map(performers.map((actor) => [actor.id, actor]));
    function entityMovesBefore(item: NonNullable<typeof timing.entities>[number], until: number,
    origin: IAutoMovieRigidTransform, site?: string): boolean {
      if (item.clock.start >= until) return false;
      const { source, channels, wings } = item.clock;
      const material = site &&
      actorAffordances.get(item.performer)?.find((
      entry,
    ) => entry.id === site);
    // Pinocchio b4a2283 include/pinocchio/src/algorithm/frames.hxx:34,50
    // and unittest/frames.cpp:137-142. Only the parent carries the local
    // frame. Without IAutoMovieAffordance.rides that parent is the model.
      const fixedInModel = site === undefined || (material && !material.rides);
      if (source.type === "entity" && source.course?.type === "placement" && !source.course.carrier &&
        !wings && (fixedInModel ||
          channels.every((c) => !c.initial && !c.roll && c.moves.every((
          m,
        ) => m.start >= until)))) {
        const p = source.course.placement;
        const sign: number = Q.dot(p.rotation, origin.rotation) < 0 ? -1 : 1;
        return !V.equals(p.position, origin.position) ||
        p.rotation.x !== sign * origin.rotation.x || p.rotation.y !== sign * origin.rotation.y ||
        p.rotation.z !== sign * origin.rotation.z || p.rotation.w !== sign * origin.rotation.w;
      }
      return true;
    }
    function station(
    id: string,
    site: string | undefined,
    until: number,
    start = timing.interval.start,
  ) {
      const actor = sources.get(id);
      if (actor && !rigs.get(id)?.human &&
        !timing.entities?.some((item) => item.performer === id && entityMovesBefore(item, until, actor.root, site)) &&
        !timing.tracks.some((item) => item.performer === id && item.start < until) &&
        !timing.humans?.some((item) => item.row.performer === id && item.row.entry < until)) {
        if (site === undefined) return actor.root;
        for (let i = 0; i < actor.frames.length; ++i) {
          const f = actor.frames[i]!;
          if (f.type === "site" && f.path.length === 1 && f.path[0] === site)
          return { position: f.world.translation, rotation: f.world.rotation };
        }
        return undefined;
      }
      if (site !== undefined && drives.rests?.(id, site, { start, end: until }))
      return drives.at(id, site, { filmSecond: start });
      const frame = fixed.get(id) ?? (site !== undefined && seatStations?.get(id)?.has(site)
      ? seatFrames?.get(id) : undefined);
      if (!frame || site === undefined) return frame;
      const local = sites.get(id)?.get(site);
      return local && Rigid.prepareCompose(frame)(local);
    }
    function frozen(id: string, site: string | undefined, entry: number) {
      if (drives.has(id)) return drives.at(id, site, { filmSecond: entry });
      const prop = props.value?.declarations.find((item) => item.id === id);
      if (!prop || prop.fixed) return station(id, site, entry);
      if (
      prop.held ||
      prop.worn ||
      prop.mounted ||
      prop.mate ||
      prop.tracks?.length ||
      prop.soft ||
      prop.softSpan
    )
      return undefined;
      if (!site) return prop.frame;
      const local = sites.get(id)?.get(site);
      return local && Rigid.prepareCompose(prop.frame)(local);
    }
    const plans: ReturnType<typeof prepareRootTracks>[] = [];
    type GazeKeys = NonNullable<ReturnType<typeof prepareGazeDwell>["value"]>;
    const gazes = new Map<string, GazeKeys[]>(
      snapshot.gazes?.map(({ subject }) => [subject, []]),
    );
    const projections = snapshot.gazes && gazeProjection(snapshot.gazes, rigs);
    const pending = new Set<IHumanAction.Part>();
    const index = new Map(performers.map(({ id }, i) => [id, i]));
    const order = lookOrder(index, timing.humans ?? []);
    if (!order) return motionFailure("motion.look", "service", selection.id,
    "independently placed targets and supports", "The performers' carrier dependencies form a cycle.");
    function observe(
    id: string,
    site: string,
    overlays: readonly GazeKeys[] = [],
  ) {
      const i = index.get(id);
      if (i === undefined) {
      // A model-free point has no articulated site. A look reads only its
      // position, so retain the prop axes and translate to its material point.
        const prop = retained.declarations.find((item) => item.id === id);
        if (!prop || !Object.hasOwn(prop.points, site) || prop.held || prop.worn || prop.mounted || prop.mate ||
          prop.tracks?.length || prop.soft || prop.softSpan || drives.has(id) ||
          (!prop.fixed && (prop.subject || timing.humans?.some(({ parts }) => parts.some((
            item,
          ) =>
            item.type === "gripOn" && item.props.take && item.props.target.type === "site" &&
            item.props.target.entity === id))))) return undefined;
        const frame = {
          position: Rigid.preparePoint(prop.frame)(prop.points[site]!.point),
          rotation: prop.frame.rotation,
        };
        return () => frame;
      }
      const rig = rigs.get(id);
      const plan = plans[i];
      if (!plan || !rig?.human || !rig.sites.has(site)) return undefined;
    // The material is fixed to a retained bone. Its pose needs neither
    // publication of every frame nor reconstruction of collision geometry.
      const projection = projections?.get(id)?.get(site)?.resolve;
      return (time: number, left: boolean) => {
        const { root, bones } = plan.pose(time, left, overlays, projection);
        const local = rigSite(rig, bones!, site)!;
        return {
          position: V.add(
            root.position,
            Q.rotateVector(root.rotation, local.position),
          ),
          rotation: Q.normalize(Q.multiply(root.rotation, local.rotation)),
        };
      };
    }
  // Seat bindings require the complete material frame. The dependency
  // order above has already compiled the carrier's independent motion.
    function carrier(
    id: string,
    site: string | undefined,
    instant: Reader.IInstant,
  ) {
      const i = index.get(id);
      const plan = i === undefined ? undefined : plans[i];
      if (!plan || rigs.get(id)?.human) return undefined;
      const sample = plan.sample(
        instant,
        undefined,
        undefined,
        "subject",
      ).subject;
      if (site === undefined) return sample.root;
      for (let j = 0; j < sample.frames.length; ++j) {
        const f = sample.frames[j]!;
        if (f.type === "site" && f.path.length === 1 && f.path[0] === site)
        return { position: f.world.translation, rotation: f.world.rotation };
      }
      return undefined;
    }
    const notesCollected: Motion.IPlacedError[] = [];
    const supports = { ...retained, carrier };
    const partByKey = precomputed && humans?.length
      ? new Map<string, IHumanAction.Part>()
      : undefined;
    const rowByOccurrenceKey = precomputed && humans?.length
      ? new Map<string, Reader.IAction>()
      : undefined;
    const occurrenceByKey = precomputed
      ? new Map<string, Reader.IAction["occurrence"]>()
      : undefined;
    if (precomputed && humans?.length) {
      for (const action of humans) {
        const occKey = precomputed.digest([
          action.row.performer,
          action.row.action,
          action.row.occurrence,
        ]);
        rowByOccurrenceKey!.set(occKey, action.row);
        for (const [partIndex, part] of action.parts.entries())
        partByKey!.set(precomputed.digest([action.row.performer, action.row.action, action.row.occurrence, partIndex]), part);
      }
    }
    if (precomputed) {
      for (const row of timing.actions)
      occurrenceByKey!.set(precomputed.digest([row.performer, row.action, row.occurrence]), row.occurrence);
    }
    for (const i of order) {
      const row = performers[i]!;
      const cachedTrack = precomputed?.tracks.get(row.id);
      const rig = rigs.get(row.id);
      if (cachedTrack) {
        for (const key of cachedTrack.pendingKeys) {
          const matched = partByKey?.get(key);
          if (matched) pending.add(matched);
        }
        for (const { occurrenceKey, event } of cachedTrack.peaks) {
          const occurrence = occurrenceByKey?.get(occurrenceKey);
          if (!occurrence) continue;
          const events = peaks.get(occurrence) ?? [];
          events.push(event);
          peaks.set(occurrence, events);
        }
        if (
        cachedTrack.bearingCourseEntries &&
        bearingCourses &&
        rowByOccurrenceKey
      ) {
          for (const [occKey, course] of cachedTrack.bearingCourseEntries) {
            const actionRow = rowByOccurrenceKey.get(occKey);
            if (actionRow) bearingCourses.set(actionRow, course);
          }
        }
        if (cachedTrack.animation.warnings.length)
        notesCollected.push(...cachedTrack.animation.warnings);
        const effectiveRig = rig && cachedTrack.animation.airborne.length
          ? { ...rig, airborne: cachedTrack.animation.airborne }
          : rig;
        if (effectiveRig) rigs.set(row.id, effectiveRig);
        plans[i] = prepareRootTracks(row, shapes, timing.tracks, timing.interval, cachedTrack.tracks, effectiveRig,
        cachedTrack.animation, gazes.get(row.id));
        continue;
      }
      const tracks = prepareEntityTracks(request, row, timing);
      if (!tracks.success) return tracks;
      const animation = preparationSpan(
        "humanTracks",
        row.id,
        () =>
          prepareHumanTracks(
            row,
            rig,
            humans ?? [],
            pending,
            station,
            frozen,
            supports,
            observe,
            sources,
            publish,
          ),
        request,
      );
      if (!animation.success) return animation;
      if (animation.value.warnings.length)
      notesCollected.push(...animation.value.warnings);
      const effectiveRig = rig && animation.value.airborne.length
        ? { ...rig, airborne: animation.value.airborne }
        : rig;
      if (effectiveRig) rigs.set(row.id, effectiveRig);
      plans[i] = prepareRootTracks(row, shapes, timing.tracks, timing.interval, tracks.value, effectiveRig, animation.value,
      gazes.get(row.id));
    }
    if (snapshot.gazes) {
    // Reciprocal looks share the original body motion. Prepare head/trunk key
    // tables first, optional preliminary eye tables when targeting eye sites,
    // and then one final prepared key table per dwell (zero read-time solves).
      const heads = new Map(
        snapshot.gazes.map(({ subject }) => [subject, new Array<GazeKeys>()]),
      );
      const needsPreliminary = snapshot.gazes.some(({ dwells }) => dwells.some((
      { target },
    ) =>
      target.kind === "person" && heads.has(target.subject)
      && projections?.get(target.subject)?.get(target.region)?.eyes));
      const preliminary = needsPreliminary
        ? new Map(
            snapshot.gazes.map(({ subject }) => [
              subject,
              new Array<GazeKeys>(),
            ]),
          )
        : undefined;
      const headSite = (id: string, site: string) => observe(
        id,
        site,
        heads.get(id),
      );
      const prelimSite = (id: string, site: string) => observe(
        id,
        site,
        preliminary && projections?.get(id)?.get(site)?.eyes
          ? preliminary.get(id)
          : heads.get(id),
      );
      const finalSite = (id: string, site: string) => observe(
        id,
        site,
        projections?.get(id)?.get(site)?.eyes ? gazes.get(id) : heads.get(id),
      );
      const beneathOf = (subject: string) => {
        const plan = plans[index.get(subject)!]!;
        return (time: number, left: boolean) => {
          const pose = plan.pose(time, left, [], null);
          return { root: pose.root, joints: pose.motion?.pose.joints ?? [] };
        };
      };
    // Pass 1: prepare head/trunk key tables against base body motion.
      for (const { subject, dwells } of snapshot.gazes) {
        const rig = rigs.get(subject);
        if (!rig?.human) return motionFailure("motion.gaze", "reference", subject,
        "a human gaze performer", "The observer has no human gaze chain.");
        const beneath = beneathOf(subject);
        for (const dwell of dwells) {
          const { root, joints } = beneath(dwell.start, false);
          const look = prepareGazeDwell(
            dwell,
            subject,
            root,
            joints,
            rig,
            [],
            (id, site) => station(id, site, dwell.end, dwell.start),
            observe,
            beneath,
            undefined,
            "head",
          );
          if (!look.success) return look;
          heads.get(subject)!.push(look.value);
        }
      }
    // Pass 2a (only when targeting an eye-dependent site): preliminary eyes against Pass 1 heads.
      if (preliminary) {
        for (const { subject, dwells } of snapshot.gazes) {
          const rig = rigs.get(subject)!;
          const beneath = beneathOf(subject);
          for (const dwell of dwells) {
            const { target } = dwell;
            const reciprocal = target.kind === "person" &&
            heads.has(target.subject);
            const { root, joints } = beneath(dwell.start, false);
            const look = prepareGazeDwell(
              dwell,
              subject,
              root,
              joints,
              rig,
              [],
              (id, site) => station(id, site, dwell.end, dwell.start),
              observe,
              beneath,
              reciprocal ? headSite : undefined,
              "final",
            );
            if (!look.success) return look;
            preliminary.get(subject)!.push(look.value);
          }
        }
      }
    // Pass 2b: final prepared key tables converging eyes on partner's prepared head/eye tables.
      for (const { subject, dwells } of snapshot.gazes) {
        const rig = rigs.get(subject)!;
        const beneath = beneathOf(subject);
        for (const dwell of dwells) {
          const { target } = dwell;
          const reciprocal = target.kind === "person" &&
          heads.has(target.subject);
          const { root, joints } = beneath(dwell.start, false);
          const look = prepareGazeDwell(
            dwell,
            subject,
            root,
            joints,
            rig,
            [],
            (id, site) => station(id, site, dwell.end, dwell.start),
            observe,
            beneath,
            reciprocal ? prelimSite : undefined,
            "final",
          );
          if (!look.success) return look;
          gazes.get(subject)!.push(look.value);
        }
      }
      for (const { subject, dwells } of snapshot.gazes) {
        const plan = plans[index.get(subject)!]!;
        for (const [i, dwell] of dwells.entries()) if (!dwell.aside) {
        const verified = prepareGazeDwell.verify(
          dwell,
          subject,
          rigs.get(subject)!,
          plan.pose,
          finalSite,
          gazes.get(subject)![i]!,
        );
        if (!verified.success) return verified;
      }
      }
    }
    let fitted = pinches.size
      ? { ...snapshot, timing: { ...timing, humans } }
      : snapshot;
    if (peaks.size) {
      const orderByTime = (a: Reader.IAnchor, b: Reader.IAnchor) => a.filmSecond -
      b.filmSecond;
      const actions: Reader.IAction[] = [];
      for (const row of timing.actions) {
        const extra = peaks.get(row.occurrence);
        if (!extra) {
          actions.push(row);
          continue;
        }
        const instants = [...row.instants];
        for (const { name, filmSecond } of extra) {
          if (instants.some((item) => item.name === name))
          return motionFailure("motion.clock", "duplicate", name, "one instant per name",
            "A fitted event duplicates an instant on this action.");
          instants.push({ name, filmSecond });
        }
        actions.push({
          ...row,
          instants: instants.sort(orderByTime),
          events: [...row.events, ...extra].sort(orderByTime),
        });
      }
      const events = actions.flatMap((row) => row.events)
      .filter((item) => item.filmSecond >= 0 && item.filmSecond < timing.interval.end).sort(orderByTime);
      fitted = { ...fitted, timing: { ...fitted.timing, actions, events } };
    }
    const groups = snapshot.groupContacts.length
      ? prepareGroupContacts(fitted, plans, rigs)
      : undefined;
    if (groups && !groups.success && !groups.value)
    return { ...groups, value: null };
    const sound = bindSoundActions(fitted, needed, {
      performers,
      plans,
      rigs,
      props: retained,
      pending,
      station,
      groups: groups?.value ?? undefined,
      simulations,
      recording,
      domains: domains || !!passages.length,
      request,
    });
    if (!sound.success) return sound;
    const { reader: accepted, snapshot: played, errors: refused } = sound.value;
    if (snapshot.releaseOnly) {
      return {
        success: true,
        value: {
          snapshot: played,
          reader: accepted,
          plans,
          rigs,
          retained: retainedPropsOf(accepted) ?? retained,
          subjects: subjectsMap,
          notes: notesCollected,
          errors: [...refused],
          travelErrors: [],
          end: timing.interval.end,
          hasDomains: false,
          hasGroups: false,
          hasPassages: false,
          pendingCount: sound.value.pending.size,
        },
      };
    }
    const native = domains
      ? prepareDomains(request, snapshot, accepted, replay)
      : { success: true as const, value: accepted };
    if (!native.value) {
      return native.success
        ? motionFailure(
            "motion.domains",
            "service",
            selection.id,
            "a bound domain reader",
            "Domain preparation returned no reader.",
          )
        : { ...native, value: null };
    }
    const reader = native.value;
    if (!groups && !domains)
    Object.defineProperty(reader, retainedMotion, { value: new MotionEnvelope(plans, selection, reader) });
    const errors = [
      ...refused,
      ...(groups && !groups.success ? groups.errors : []),
      ...(native.success ? [] : native.errors),
    ];
    const travelErrors: IAutoMovieCompilerFinding[] = [];
    let end = timing.interval.end;
    for (const { row, force, travel, travelOffset = 0 } of timing.humans ??
      []) {
      if (force?.refusal && row.entry + force.push <= row.interval.end) {
        errors.push(force.refusal);
        end = Math.min(end, row.entry + force.push);
      }
      if (travel?.refusal) {
        const stopAt = row.entry + travelOffset + travel.seconds;
        notesCollected.push({
          ...travel.refusal.motion,
          performer: row.performer,
          act: row.program,
          location: {
            ...travel.refusal.motion.location,
            subject: row.performer,
            filmTime: stopAt,
          },
        });
        travelErrors.push(travel.refusal.finding);
        end = Math.min(end, stopAt);
      }
    }
    const kept = new Set(played.timing.humans?.map(({ row }) => row));
    for (const action of passages) if (kept.has(action.row)) {
    const proof = prepareKeepClear(action, reader, { snapshot, request });
    if (!proof.success) errors.push(...proof.errors);
  }
    return {
      success: true,
      value: {
        snapshot: played,
        reader,
        plans,
        rigs,
        retained: retainedPropsOf(reader) ?? retained,
        subjects: subjectsMap,
        notes: notesCollected,
        errors,
        travelErrors,
        end,
        hasDomains: domains,
        hasGroups: !!groups,
        hasPassages: !!passages.length,
        pendingCount: sound.value.pending.size,
      },
    };
  }
}
