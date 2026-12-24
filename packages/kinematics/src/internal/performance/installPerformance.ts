import {
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieCompilerEnvironment,
  IAutoMovieCompilerFinding,
  IAutoMovieCompilerSelection,
  IAutoMovieEnvironment,
  IAutoMovieResult,
  IAutoMovieRigidTransform,
  IAutoMovieCompilerMotion as Motion,
  IAutoMovieMotionPerformance as Performance,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieCompilerRegistry as Registry,
  IAutoMovieCompilerRequest as Request,
} from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";
import { prepareHumanTracks } from "../human-action/prepareHumanTracks";
import { prepareDrives } from "../human-drive/prepareDrives";
import { observeStepOver } from "../human-step-over/observeStepOver";
import type { IBearingCourse } from "../human-support/IBearingCourse";
import { motionFailure } from "../motion/motionFailure";
import type { installReplay } from "../playback/installReplay";
import { withoutValue } from "../query-answer/withoutValue";
import type { ICallList } from "./ICallList";
import type { IClockFacts } from "./IClockFacts";
import type { IPerformanceSnapshot } from "./IPerformanceSnapshot";
import type { IPerformanceTiming } from "./IPerformanceTiming";
import type { IScheduleFinding } from "./IScheduleFinding";
import type { ISolvedPerformance } from "./ISolvedPerformance";
import { bindPerformance } from "./bindPerformance";
import { branchPerformance } from "./branchPerformance";
import { clockSources } from "./clockSources";
import { diagnoseActions } from "./diagnoseActions";
import { gazeProjection } from "./gazeProjection";
import { interceptPrefix } from "./interceptPrefix";
import { lookOrder } from "./lookOrder";
import { preparationSpan } from "./preparationSpan";
import { prepareClockFacts } from "./prepareClockFacts";
import { prepareEntityTracks } from "./prepareEntityTracks";
import { preparePerformanceReader } from "./preparePerformanceReader";
import { preparePropSites } from "./preparePropSites";
import { prepareRootTracks } from "./prepareRootTracks";
import { prepareSnapshot } from "./prepareSnapshot";
import { prepareSubject } from "./prepareSubject";
import { projectDrivesInput } from "./projectDrivesInput";
import { projectPerformerInput } from "./projectPerformerInput";
import { projectPropsInput } from "./projectPropsInput";
import { projectSolvedPerformance } from "./projectSolvedPerformance";
import { readCalls } from "./readCalls";
import { readCueTracks } from "./readCueTracks";
import { readTiming } from "./readTiming";
import type { registerPhaseClock } from "./registerPhaseClock";
import { reportPerformanceFailure } from "./reportPerformanceFailure";
import { resolveInstant } from "./resolveInstant";
import { retainedPropsOf, type IRetainedProps } from "./retainedProps";
import { rigSite, rigsOf } from "./retainedRigs";
import { selectWindow } from "./selectWindow";
import { validateDemand } from "./validateDemand";

export function installPerformance(
  registry: Registry,
  clock: ReturnType<typeof registerPhaseClock>,
  replay: ReturnType<typeof installReplay>,
): (request: Request) => Methods {
  const calls = registry.register<Selection, ICallList, string, "content">({
    name: "motion.calls",
    keying: "content",
    execute: (context, { input }) => readCalls(context, input),
  });

  const sources = registry.register<Selection, ReturnType<typeof clockSources>, string, "content">(
    {
      name: "motion.clockSources",
      keying: "content",
      execute(context, key) {
        const list = calls(context, key);
        return list.success
          ? {
              success: true,
              value: clockSources(context, key.input, list.value),
            }
          : list;
      },
    },
  );

  const launchSnapshot = registry.register<{
    selection: Selection; facts: IClockFacts;
  }, IPerformanceSnapshot, string, "content">({
    name: "motion.launchSnapshot",
    keying: "content",
    execute(context, { input: { selection, facts } }) {
      const key = { type: "content" as const, input: selection };
      const list = calls(context, key);
      if (!list.success) return list;
      const source = sources(context, key);
      if (!source.success) return source;
      const before = interceptPrefix(
        list.value,
        source.value.catches,
        facts.releases,
      );
      if (!before.success) return before;
      const performers = [
        ...new Set(before.value.calls.map((call) => call.performer)),
      ];
      return prepareSnapshot(
        context,
        selection,
        clock,
        facts,
        before.value,
        true,
        performers,
      );
    },
  });

  const catchPrefixSolve = registry.register<{
    selection: Selection; facts: IClockFacts;
  }, IAutoMovieResult<NonNullable<IClockFacts["releases"]>, IAutoMovieCompilerFinding, null>, string, "content">({
    name: "motion.catchPrefixSolve", keying: "content",
    execute(context, { input: { selection, facts } }) {
      const scope = context.request!;
      const source = sources(context, { type: "content", input: selection });
      if (!source.success) return source;
      const { catches } = source.value;
      if (!catches.length)
        return { success: true, value: { success: true, value: [] } };
      let known: IClockFacts = facts;
      let missing = catches.length;
      for (;;) {
        const prefix = launchSnapshot(context, { type: "content", input: { selection, facts: known } });
        if (!prefix.success) return prefix;
        const performers = prefix.value.performers.map((actor) => actor.id);
        const solved = preparationSpan("catchBinding", selection.id, () =>
          bindPerformance.solve(scope, prefix.value, { performers }), scope);
        if (!solved.success)
          return { success: true, value: { ...solved, value: null } };
        const releaseMap = retainedPropsOf(solved.value.reader)?.releases;
        const releases: NonNullable<IClockFacts["releases"]>[number][] = [];
        const { timing } = prefix.value;
        const names = new Map(timing.calls.map((item) => [
          context.digest([timing.performers[item.index], item.ordinal]), item.action,
        ]));
        for (const event of solved.value.reader.interactions) {
          const path = releaseMap?.get(event.id);
          if (!path || event.kind !== "release") continue;
          const action = names.get(context.digest([event.actor, event.actionIndex]));
          if (action !== undefined)
            releases.push({ action, event, launch: path.launch });
        }
        const waiting = catches.filter((
          { part: { props: { against, prop } } },
        ) =>
          !releases.some(({ event, action }) => action === against.action &&
            event.actor === against.performer && event.object === prop));
        if (!waiting.length)
          return { success: true, value: { success: true, value: releases } };
        if (waiting.length >= missing) {
          return {
            success: true,
            value: solved.value.errors.length ? { success: false, value: null, errors: solved.value.errors }
              : motionFailure("motion.intercept", "timing", waiting[0]!.action, "an independent launch",
              "No further launch can be established before the remaining catches.", ["against"]),
          };
        }
        missing = waiting.length;
        known = { ...facts, releases };
      }
    },
  });

  const clockFactsQuery = registry.register<Selection, IAutoMovieResult<IClockFacts, IAutoMovieCompilerFinding, null>, string, "content">(
    {
      name: "motion.clockFacts",
      keying: "content",
      execute(context, { input: selection }) {
        const scope = context.request!;
        const source = sources(context, { type: "content", input: selection });
        if (!source.success) return source;
        const facts = prepareClockFacts(scope, source.value);
        if (!facts.success) return { success: true, value: facts };
        if (!source.value.catches.length)
          return { success: true, value: facts };
        const catches = catchPrefixSolve(context, {
          type: "content",
          input: { selection, facts: facts.value },
        });
        if (!catches.success) return catches;
        if (!catches.value.success)
          return { success: true, value: catches.value };
        return {
          success: true,
          value: {
            success: true,
            value: { ...facts.value, releases: catches.value.value },
          },
        };
      },
    },
  );

  const snapshot = registry.register<{
    selection: Selection; hasFacts: boolean;
  }, IPerformanceSnapshot, string, "content">({
    name: "motion.performance", keying: "content",
    execute(context, { input: { selection, hasFacts } }) {
      if (!hasFacts) return prepareSnapshot(context, selection, clock);
      const facts = clockFactsQuery(context, { type: "content", input: selection });
      if (!facts.success) return facts;
      if (!facts.value.success) return motionFailure("motion.prepare", "service", selection.id,
        "valid clock facts", "Clock facts failed to prepare.");
      const list = calls(context, { type: "content", input: selection });
      return list.success ? prepareSnapshot(context, selection, clock, facts.value.value, list.value) : list;
    },
  });

  const performerInput = registry.register<{
    selection: Selection; performerId: string;
  }, projectPerformerInput.ISlice, string, "content">({
    name: "motion.performerInput", keying: "content",
    execute(context, { input: { selection, performerId } }) {
      const snap = snapshot(context, { type: "content", input: { selection, hasFacts: true } });
      if (!snap.success) return snap;
      const slice = projectPerformerInput(snap.value, performerId);
      if (!slice) return motionFailure("motion.prepare", "reference", performerId,
        "a declared performer", "A requested performer is absent.");
      return { success: true, value: slice };
    },
  });

  const propsInput = registry.register<Selection, projectPropsInput.ISlice, string, "content">(
    {
      name: "motion.propsInput",
      keying: "content",
      execute(context, { input: selection }) {
        const snap = snapshot(context, {
          type: "content",
          input: { selection, hasFacts: true },
        });
        if (!snap.success) return snap;
        return { success: true, value: projectPropsInput(snap.value) };
      },
    },
  );

  const drivesInput = registry.register<Selection, projectDrivesInput.ISlice, string, "content">(
    {
      name: "motion.drivesInput",
      keying: "content",
      execute(context, { input: selection }) {
        const snap = snapshot(context, {
          type: "content",
          input: { selection, hasFacts: true },
        });
        if (!snap.success) return snap;
        return { success: true, value: projectDrivesInput(snap.value) };
      },
    },
  );

  const subjectQuery = registry.register<{
    selection: Selection; performerId: string;
  }, IAutoMovieResult<bindPerformance.IPrecomputedSubject, IAutoMovieCompilerFinding, null>, string, "content">(
    {
      name: "motion.subject",
      keying: "content",
      opaque: true,
      execute(context, { input: { selection, performerId } }) {
        const scope = context.request!;
        const slice = performerInput(context, {
          type: "content",
          input: { selection, performerId },
        });
        if (!slice.success) return slice;
        let placements: readonly IAutoMovieEnvironment.IPlacement[] = [];
        const { environment, row, domainActor, keepClearActor } = slice.value;
        if (environment && row.source.type === "placement") {
          const compiled: ReturnType<IAutoMovieCompilerEnvironment["compile"]> = scope.environment.compile(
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
          if (!compiled.success)
            return { success: true, value: withoutValue(compiled) };
          placements = compiled.value.placements;
        }
        const demand: Reader.IRequest = keepClearActor
          ? { shapes: [performerId] }
          : {};
        const prepared = preparationSpan(
          "subjectBinding",
          performerId,
          () =>
            prepareSubject(
              scope,
              emptySliceSnapshot(slice.value),
              row,
              demand,
              placements,
              domainActor,
            ),
          scope,
        );
        return { success: true, value: prepared };
      },
    },
  );

  const propSitesQuery = registry.register<Selection, IAutoMovieResult<IRetainedProps, IAutoMovieCompilerFinding, null>, string, "content">(
    {
      name: "motion.propSites",
      keying: "content",
      opaque: true,
      execute(context, { input: selection }) {
        const scope = context.request!;
        const slice = propsInput(context, { type: "content", input: selection });
        if (!slice.success) return slice;
        return {
          success: true,
          value: preparePropSites.fromSlice(scope, slice.value),
        };
      },
    },
  );

  const drivesQuery = registry.register<Selection, IAutoMovieResult<{
    readonly drives: NonNullable<ReturnType<typeof prepareDrives>["value"]>;
    readonly pinchesByKey: ReadonlyMap<string, readonly IHumanAction.Part[]>;
  }, IAutoMovieCompilerFinding, null>, string, "content">({
    name: "motion.drives", keying: "content", opaque: true,
    execute(context, { input: selection }) {
      const scope = context.request!;
      const slice = drivesInput(context, { type: "content", input: selection });
      if (!slice.success) return slice;
      const props = propSitesQuery(context, { type: "content", input: selection });
      if (!props.success) return props;
      if (!props.value.success) return { success: true, value: props.value };
      const drive = prepareDrives.fromSlice(slice.value, scope, props.value.value);
      if (!drive.success) return { success: true, value: drive };
      const doubled = props.value.value.declarations.filter((p) => p.tracks?.length && drive.value.has(p.id));
      if (doubled.length) return { success: true, value: { success: false, value: null,
        errors: doubled.flatMap((p) => motionFailure("motion.drive", "service", p.id, "one composed articulation timeline",
          "Self-driven tracks and placed drives cannot be resolved independently.").errors) } };
      const pinchesByKey = new Map<string, readonly IHumanAction.Part[]>();
      if (drive.value.pinches.size) {
        for (const action of slice.value.actions) {
          for (const [partIndex, part] of action.parts.entries()) {
            const expanded = drive.value.pinches.get(part);
            if (expanded)
              pinchesByKey.set(context.digest([action.row.performer, action.row.action, action.row.occurrence, partIndex]), expanded);
          }
        }
      }
      return { success: true, value: { success: true, value: { drives: drive.value, pinchesByKey } } };
    },
  });

  const performerTracksQuery = registry.register<{
    selection: Selection; performerId: string;
  }, IAutoMovieResult<bindPerformance.IPrecomputedTracks, IAutoMovieCompilerFinding, null>, string, "content">({
    name: "motion.performerTracks", keying: "content", opaque: true,
    execute(context, { input: { selection, performerId } }) {
      const scope = context.request!;
      const slice = performerInput(context, { type: "content", input: { selection, performerId } });
      if (!slice.success) return slice;
      const ownSubject = subjectQuery(context, { type: "content", input: { selection, performerId } });
      if (!ownSubject.success) return ownSubject;
      if (!ownSubject.value.success)
        return { success: true, value: ownSubject.value };
      const props = propSitesQuery(context, { type: "content", input: selection });
      if (!props.success) return props;
      if (!props.value.success) return { success: true, value: props.value };
      const propData = props.value.value;
      const driveResult = drivesQuery(context, { type: "content", input: selection });
      if (!driveResult.success) return driveResult;
      if (!driveResult.value.success)
        return { success: true, value: driveResult.value };
      const { drives, pinchesByKey } = driveResult.value.value;

      const { subject, rig } = ownSubject.value.value;
      const tracks = prepareEntityTracks(scope, subject, emptySliceSnapshot(slice.value).timing);
      if (!tracks.success) return { success: true, value: tracks };

      // Build lazy cross-performer accessors so independent performers record zero edges to siblings.
      const fixed = new Map<string, IAutoMovieRigidTransform>();
      const seatFrames = propData.seatStations ? new Map<string, IAutoMovieRigidTransform>() : undefined;
      for (let i = 0; i < propData.declarations.length; ++i) {
        const p = propData.declarations[i]!;
        if (drives.has(p.id) || p.tracks?.length || p.soft || p.softSpan)
          continue;
        if (p.fixed) fixed.set(p.id, p.frame);
        else if (seatFrames && propData.seatStations?.has(p.id))
          seatFrames.set(p.id, p.frame);
      }
      const sites = propData.sites;
      const loadedSubjects = new Map<string, bindPerformance.IPrecomputedSubject>([[performerId, ownSubject.value.value]]);
      const loadedSlices = new Map<string, projectPerformerInput.ISlice>([[performerId, slice.value]]);
      const loadedPlans = new Map<string, ReturnType<typeof prepareRootTracks>>();
      // Refusals of the other performers that these tracks asked for.
      const refused = new Set<IAutoMovieCompilerFinding>();

      const getSubject = (
        id: string,
      ): bindPerformance.IPrecomputedSubject | undefined => {
        if (loadedSubjects.has(id)) return loadedSubjects.get(id);
        const res = subjectQuery(context, { type: "content", input: { selection, performerId: id } });
        if (!res.success) return undefined;
        if (!res.value.success) {
          for (const error of res.value.errors) refused.add(error);
          return undefined;
        }
        loadedSubjects.set(id, res.value.value);
        return res.value.value;
      };
      const getSlice = (
        id: string,
      ): projectPerformerInput.ISlice | undefined => {
        if (loadedSlices.has(id)) return loadedSlices.get(id);
        const res = performerInput(context, { type: "content", input: { selection, performerId: id } });
        if (!res.success) return undefined;
        loadedSlices.set(id, res.value);
        return res.value;
      };
      const getPlan = (
        id: string,
      ): ReturnType<typeof prepareRootTracks> | undefined => {
        if (loadedPlans.has(id)) return loadedPlans.get(id);
        const sub = getSubject(id);
        const trk = performerTracksQuery(context, { type: "content", input: { selection, performerId: id } });
        const snap = snapshot(context, { type: "content", input: { selection, hasFacts: true } });
        if (!sub || !trk.success || !snap.success) return undefined;
        if (!trk.value.success) {
          for (const error of trk.value.errors) refused.add(error);
          return undefined;
        }
        const effectiveRig = sub.rig && trk.value.value.animation.airborne.length
          ? { ...sub.rig, airborne: trk.value.value.animation.airborne } : sub.rig;
        const plan = prepareRootTracks(sub.subject, sub.shapes, snap.value.timing.tracks, snap.value.timing.interval,
          trk.value.value.tracks, effectiveRig, trk.value.value.animation, undefined);
        loadedPlans.set(id, plan);
        return plan;
      };

      const actorAffordances = new Map<string, NonNullable<NonNullable<bindPerformance.IPrecomputedSubject["rig"]>["affordances"]>>();
      if (rig?.affordances) actorAffordances.set(performerId, rig.affordances);
      const getAffordances = (id: string) => {
        if (actorAffordances.has(id)) return actorAffordances.get(id);
        const sub = getSubject(id);
        if (sub?.rig?.affordances) {
          actorAffordances.set(id, sub.rig.affordances);
          return sub.rig.affordances;
        }
        return undefined;
      };

      const lazySources: ReadonlyMap<string, Reader.ISubject> = {
        get size() { return loadedSubjects.size; },
        has(id: string) { return getSubject(id) !== undefined; },
        get(id: string) { return getSubject(id)?.subject; },
        forEach(fn) { loadedSubjects.forEach((v, k) => fn(v.subject, k, lazySources)); },
        entries() { return [...loadedSubjects.entries()].map(([k, v]) => [k, v.subject] as [string, Reader.ISubject])[Symbol.iterator](); },
        keys() { return loadedSubjects.keys(); },
        values() { return [...loadedSubjects.values()].map((v) => v.subject)[Symbol.iterator](); },
        [Symbol.iterator]() { return this.entries(); },
      };

      function entityMovesBefore(
        item: NonNullable<IPerformanceTiming["entities"]>[number],
        until: number,
        origin: IAutoMovieRigidTransform,
        site?: string,
      ): boolean {
        if (item.clock.start >= until) return false;
        const { source, channels, wings } = item.clock;
        const material = site && getAffordances(item.performer)?.find((entry) => entry.id === site);
        const fixedInModel = site === undefined || (material && !material.rides);
        if (source.type === "entity" && source.course?.type === "placement" && !source.course.carrier &&
            !wings && (fixedInModel || channels.every((c) => !c.initial && !c.roll && c.moves.every((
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
        start = 0,
      ) {
        const sub = getSubject(id);
        if (sub && !sub.rig?.human) {
          const otherSlice = getSlice(id);
          if (otherSlice
              && !otherSlice.ownEntities.some((item) => entityMovesBefore(item, until, sub.subject.root, site))
              && !otherSlice.ownTracks.some((item) => item.start < until)
              && !otherSlice.relevantHumans.some((item) => item.row.performer === id && item.row.entry < until)) {
            if (site === undefined) return sub.subject.root;
            return findSiteFrame(sub.subject.frames, site);
          }
        }
        if (
          site !== undefined && drives.rests?.(id, site, { start, end: until })
        )
          return drives.at(id, site, { filmSecond: start });
        const frame = fixed.get(id) ?? (site !== undefined && propData.seatStations?.get(id)?.has(site)
          ? seatFrames?.get(id) : undefined);
        if (!frame || site === undefined) return frame;
        const local = sites.get(id)?.get(site);
        return local && composeTransform(frame, local);
      }

      function frozen(id: string, site: string | undefined, entry: number) {
        if (drives.has(id)) return drives.at(id, site, { filmSecond: entry });
        const prop = propData.declarations.find((item) => item.id === id);
        if (!prop || prop.fixed) return station(id, site, entry);
        if (
          prop.held || prop.worn || prop.mounted || prop.mate || prop.tracks?.length || prop.soft || prop.softSpan
        )
          return undefined;
        if (!site) return prop.frame;
        const local = sites.get(id)?.get(site);
        return local && composeTransform(prop.frame, local);
      }

      function observe(id: string, site: string) {
        const sub = getSubject(id);
        if (!sub) {
          const prop = propData.declarations.find((item) => item.id === id);
          if (!prop || !Object.hasOwn(prop.points, site) || prop.held || prop.worn || prop.mounted || prop.mate ||
              prop.tracks?.length || prop.soft || prop.softSpan || drives.has(id)) return undefined;
          if (!prop.fixed) {
            if (prop.subject) return undefined;
            const snap = snapshot(context, { type: "content", input: { selection, hasFacts: true } });
            if (snap.success && snap.value.timing.humans?.some(({ parts }) => parts.some((
              item,
            ) =>
                item.type === "gripOn" && item.props.take && item.props.target.type === "site" &&
                item.props.target.entity === id))) return undefined;
          }
          const frame = { position: Rigid.preparePoint(prop.frame)(prop.points[site]!.point), rotation: prop.frame.rotation };
          return () => frame;
        }
        if (!sub.rig?.human || !sub.rig.sites.has(site)) return undefined;
        const plan = getPlan(id);
        if (!plan) return undefined;
        const snap = snapshot(context, { type: "content", input: { selection, hasFacts: true } });
        const projections = snap.success && snap.value.gazes
          ? gazeProjection(snap.value.gazes, new Map([[id, sub.rig]])) : undefined;
        const projection = projections?.get(id)?.get(site)?.resolve;
        return (time: number, left: boolean) => {
          const { root, bones } = plan.pose(time, left, [], projection);
          return composeTransform(root, rigSite(sub.rig!, bones!, site)!);
        };
      }

      function carrier(
        id: string,
        site: string | undefined,
        instant: Reader.IInstant,
      ) {
        const sub = getSubject(id);
        if (!sub || sub.rig?.human) return undefined;
        const plan = getPlan(id);
        if (!plan) return undefined;
        const sample = plan.sample(instant, undefined, undefined, "subject").subject;
        if (site === undefined) return sample.root;
        return findSiteFrame(sample.frames, site);
      }

      // Fresh local bearingCourses map (never mutate shared memoized propSites.bearingCourses).
      const localBearingCourses = propData.bearingCourses ? new Map<Reader.IAction, IBearingCourse>() : undefined;
      const localAffordances = new Map<string, NonNullable<NonNullable<bindPerformance.IPrecomputedSubject["rig"]>["affordances"]>>();
      const supports: IRetainedProps = {
        ...propData,
        ...(localBearingCourses ? { bearingCourses: localBearingCourses } : {}),
        drives,
        carrier,
        actorAffordances: {
          get size() { return localAffordances.size; },
          has(id: string) { return getAffordances(id) !== undefined; },
          get(id: string) { return getAffordances(id); },
          forEach(fn) { localAffordances.forEach((v, k) => fn(v, k, supports.actorAffordances!)); },
          entries() { return localAffordances.entries(); },
          keys() { return localAffordances.keys(); },
          values() { return localAffordances.values(); },
          [Symbol.iterator]() { return localAffordances.entries(); },
        },
      };

      const ownHumans = pinchesByKey.size
        ? slice.value.relevantHumans.map((action) => {
          const expanded = action.parts.flatMap((part, partIndex) =>
            pinchesByKey.get(context.digest([action.row.performer, action.row.action, action.row.occurrence, partIndex])) ?? [part]);
          return expanded.length !== action.parts.length || expanded.some((
            p,
            i,
          ) => p !== action.parts[i])
            ? { ...action, parts: expanded } : action;
        })
        : slice.value.relevantHumans;

      const localPending = new Set<IHumanAction.Part>();
      const localPeaks: { readonly occurrenceKey: string; readonly event: Reader.IEvent }[] = [];
      function publish(row: Reader.IAction, instant: Reader.IAnchor): void {
        if (instant.filmSecond > row.interval.end) return;
        const { performer, action: anchor, occurrence } = row;
        localPeaks.push({
          occurrenceKey: context.digest([performer, anchor, occurrence]),
          event: { ...instant, performer, anchor, occurrence },
        });
      }

      const animation = preparationSpan("humanTracks", performerId, () =>
        prepareHumanTracks(subject, rig, ownHumans, localPending, station, frozen, supports, observe, lazySources, publish), scope);
      // Without a refused performer these tracks miss what they asked for, so
      // the fault to report is the one of that performer.
      if (!animation.success) return { success: true, value: refused.size
        ? { success: false, value: null, errors: [...refused] } : animation };

      const pendingKeys: string[] = [];
      if (localPending.size) {
        for (const action of ownHumans) {
          for (const [partIndex, part] of action.parts.entries()) {
            if (localPending.has(part))
              pendingKeys.push(context.digest([action.row.performer, action.row.action, action.row.occurrence, partIndex]));
          }
        }
      }
      const bearingCourseEntries = localBearingCourses?.size
        ? [...localBearingCourses.entries()].map(([actionRow, course]) =>
          [context.digest([actionRow.performer, actionRow.action, actionRow.occurrence]), course] as const)
        : undefined;

      return {
        success: true,
        value: {
          success: true,
          value: {
            tracks: tracks.value,
            animation: animation.value,
            pendingKeys,
            peaks: localPeaks,
            ...(bearingCourseEntries ? { bearingCourseEntries } : {}),
          },
        },
      };
    },
  });

  const performanceSolve = registry.register<Selection, IAutoMovieResult<ISolvedPerformance, IAutoMovieCompilerFinding, null>, string, "content">({
    name: "motion.performanceSolve", keying: "content", opaque: true,
    execute(context, { input: selection }) {
      const scope = context.request!;
      const snap = snapshot(context, { type: "content", input: { selection, hasFacts: true } });
      if (!snap.success) return snap;
      const { timing } = snap.value;
      // One run names every independent fault. A finding that several performers
      // share is one object and is reported once.
      const refusals = new Set<IAutoMovieCompilerFinding>();
      function refuse(errors: readonly IAutoMovieCompilerFinding[]): void {
        for (const error of errors) refusals.add(error);
      }
      const used = new Set<string>();
      for (const row of snap.value.performers) {
        if (row.source.type === "placement") {
          const identity = context.digest([row.source.path, row.source.iterations]);
          if (used.has(identity)) refuse(motionFailure("motion.entry", "duplicate", row.id,
            "one controller per placement", "Two performers control the same placed instance.").errors);
          used.add(identity);
        }
      }
      // Compute carrier/look dependency order before evaluating performer tracks.
      const index = new Map<string, number>();
      for (let i = 0; i < snap.value.performers.length; ++i)
        index.set(snap.value.performers[i]!.id, i);
      const order = lookOrder(index, timing.humans ?? []);
      if (!order) refuse(motionFailure("motion.look", "service", selection.id,
        "independently placed targets and supports", "The performers' carrier dependencies form a cycle.").errors);
      const subjects = new Map<string, bindPerformance.IPrecomputedSubject>();
      for (const row of snap.value.performers) {
        const sub = subjectQuery(context, { type: "content", input: { selection, performerId: row.id } });
        if (!sub.success) return sub;
        if (sub.value.success) subjects.set(row.id, sub.value.value);
        else refuse(sub.value.errors);
      }
      const props = propSitesQuery(context, { type: "content", input: selection });
      if (!props.success) return props;
      if (!props.value.success) refuse(props.value.errors);
      // Drives read the props. Every track reads both, and its order needs an open chain.
      const drivesRes = drivesQuery(context, { type: "content", input: selection });
      if (!drivesRes.success) return drivesRes;
      if (!drivesRes.value.success) refuse(drivesRes.value.errors);

      const tracks = new Map<string, bindPerformance.IPrecomputedTracks>();
      if (order && drivesRes.value.success) for (const i of order) {
        const row = snap.value.performers[i]!;
        const trk = performerTracksQuery(context, { type: "content", input: { selection, performerId: row.id } });
        if (!trk.success) return trk;
        if (trk.value.success) tracks.set(row.id, trk.value.value);
        else refuse(trk.value.errors);
      }
      if (refusals.size || !props.value.success || !drivesRes.value.success)
        return { success: true, value: { success: false, value: null, errors: [...refusals] } };

      const precomputed: bindPerformance.IPrecomputed = {
        subjects,
        props: props.value.value,
        drives: drivesRes.value.value.drives,
        pinchesByKey: drivesRes.value.value.pinchesByKey,
        tracks,
        digest: (value) => context.digest(value),
      };
      const solved = preparationSpan("performanceBinding", selection.id, () =>
        bindPerformance.solve(scope, snap.value, {}, true, replay, precomputed), scope);
      return { success: true, value: solved };
    },
  });

  // Keep only the public clock rows. The request publishes relative findings
  // against the current source locations even when placement is reused.
  const schedule = registry.register<{
    selection: Selection; facts: IClockFacts; diagnose: boolean;
  }, IAutoMovieResult<Schedule, Registry.IRelative<string>, Schedule | null>, string, "content">({
    name: "motion.schedule", keying: "content",
    execute(context, { input: { selection, facts, diagnose } }) {
      const list = calls(context, { type: "content", input: selection });
      if (!list.success) return list;
      const report = readTiming(context, selection, clock, facts, list.value, diagnose);
      if (!report.success && !report.value) return { ...report, value: null };
      const { actions, calls: entries, performers, interval, cues, interactions, events } = report.value!;
      const value = { actions, calls: entries, performers, interval, cues, interactions, events };
      return { success: true, value: { ...report, value } };
    },
  });

  return (request) => {
    function products(
      scope: Request,
      selection: Selection,
    ): IAutoMovieResult<IClockFacts | null, IAutoMovieCompilerFinding, null> {
      const result = scope.run<IAutoMovieResult<IClockFacts, IAutoMovieCompilerFinding, null> | null, string>(
        { selection },
        (context) => {
          const root = context.member(
            "performance",
            selection.id,
            selection.scope,
          );
          if (!root || !root.child("performers")!.child(0))
            return { success: true, value: null };
          return clockFactsQuery(context, { type: "content", input: selection });
        },
      );
      if (!result.success) return result;
      if (result.value === null) return { success: true, value: null };
      if (!result.value.success)
        return reportPerformanceFailure(scope, selection, result.value);
      return result.value;
    }

    function timing(source: Reader.ISource, diagnose = false): Timing {
      if (typeof source !== "string" && "read" in source) {
        const opening = source.read({ filmSecond: source.interval.start });
        if (!opening.success) return opening;
        return {
          success: true,
          value: {
            interval: source.interval,
            calls: [],
            performers: opening.value.performers.map((row) => row.id),
            actions: source.actions,
            cues: source.cues,
            interactions: source.interactions,
            events: source.events,
          },
        };
      }
      const selection: Selection = select(source);
      const scope = typeof source !== "string" && "type" in source
        ? request.with(source)
        : request;
      const facts = products(scope, selection);
      if (!facts.success) return facts;
      const timed = scope.run<Schedule, string, Schedule | null>(
        { selection },
        (context) => {
          if (facts.value === null)
            return readTiming(context, selection, clock, undefined, undefined, diagnose);
          const result = schedule(context, {
            type: "content",
            input: { selection, facts: facts.value, diagnose },
          });
          return result.success ? result.value : result;
        },
      );
      return timed.success
        ? timed
        : { ...timed, errors: locateScheduleErrors(timed.errors) };
    }

    function build(
      source: Reader.ISource, demand: Reader.IRequest = {}, recording: boolean = false,
      notes?: Motion.IPlacedError[],
    ): IAutoMovieResult<Reader, IAutoMovieCompilerFinding, Reader | null> {
      if (typeof source !== "string" && "read" in source)
        return selectWindow(source, demand);
      const selection: Selection = select(source);
      const scope: Request = typeof source !== "string" && "type" in source
        ? request.with(source)
        : request;
      const facts = products(scope, selection);
      if (!facts.success) return facts;
      if (facts.value === null) {
        const empty = scope.run({ selection }, (context) =>
          snapshot(context, {
            type: "content",
            input: { selection, hasFacts: false },
          }),
        );
        if (!empty.success)
          return { ...empty, errors: locateScheduleErrors(empty.errors) };
        const validated = validateDemand(
          empty.value.timing.performers,
          empty.value.timing.interval,
          demand,
        );
        if (!validated.success)
          return reportPerformanceFailure(scope, selection, validated);
        const bound = preparationSpan(
          "performanceBinding",
          selection.id,
          () =>
            bindPerformance(
              scope,
              empty.value,
              demand,
              recording,
              replay,
              notes,
            ),
          scope,
        );
        return bound.success
          ? bound
          : reportPerformanceFailure(scope, selection, bound);
      }
      const solved = scope.run({ selection }, (context) => {
        const snap = snapshot(context, {
          type: "content",
          input: { selection, hasFacts: true },
        });
        if (!snap.success) return snap;
        return performanceSolve(context, { type: "content", input: selection });
      });
      // Relative schedule findings acquire their public location only after the query.
      if (!solved.success)
        return { ...solved, errors: locateScheduleErrors(solved.errors) };
      if (!solved.value.success)
        return reportPerformanceFailure(scope, selection, solved.value);
      const projected = projectSolvedPerformance(
        scope,
        solved.value.value,
        demand,
        recording,
        notes,
      );
      return projected.success
        ? projected
        : reportPerformanceFailure(scope, selection, projected);
    }

    const prepare: Methods["prepare"] = (source, demand, recording) => {
      const result = build(source, demand, recording);
      return result.success ? result : { ...result, value: null };
    };

    return {
      prepare,
      performers(source) {
        const result = timing(source);
        if (!result.success) return { ...result, value: null };
        const ids = result.value.performers;
        if (typeof source !== "string" && "read" in source) {
          const rigs = rigsOf(source);
          return { success: true, value: { ids, humans: ids.filter((id) => rigs?.get(id)?.human === true) } };
        }
        const selection: Selection = select(source);
        const scope = typeof source !== "string" && "type" in source ? request.with(source) : request;
        const listed = scope.run<readonly string[], string>({ selection }, (
          context,
        ) => {
          const root = context.member("performance", selection.id, selection.scope);
          const rows = root?.child("performers");
          const humans: string[] = [];
          for (const id of ids) {
            const src = rows?.named(id)?.child("source")?.value;
            if (src?.type === "spawn" && (src.subject.type === "human"
                || (src.subject.type === "reference" && src.subject.target === "human"))) {
              humans.push(id);
            }
          }
          return { success: true, value: humans };
        });
        return listed.success ? { success: true, value: { ids, humans: listed.value } } : listed;
      },
      stepOver(reader, { subject, action, occurrence, rate }) {
        const steps = rigsOf(reader)?.get(subject)?.steps?.filter((item) => {
          const row = item.action;
          if (row.action !== action || row.interval.end < reader.interval.start ||
              row.interval.start > reader.interval.end) return false;
          if (!occurrence) return true;
          const actual = row.occurrence;
          return actual.root === occurrence.root && actual.path.length === occurrence.path.length &&
            actual.path.every((name, i) => name === occurrence.path[i]) &&
            actual.iterations.length === occurrence.iterations.length &&
            actual.iterations.every((index, i) => index === occurrence.iterations[i]);
        });
        if (steps?.length !== 1) return motionFailure("motion.stepOver", "reference", action,
          "one retained crossing", "The requested step is absent or ambiguous.");
        return observeStepOver(reader, subject, steps[0]!.action, steps[0]!.clock, rate);
      },
      branch(source, edit) {
        const original = prepare(source);
        if (!original.success) return original;
        const scope = typeof source !== "string" && "type" in source ? request.with(source) : request;
        return branchPerformance(scope, clock, original.value, edit);
      },
      diagnostic(source, demand) {
        const notes: Motion.IPlacedError[] = [];
        const result = build(source, demand, false, notes);
        const motionErrors = notes.filter((note) => note.severity === "error");
        const motionWarnings = notes.filter((note) => note.severity !== "error");
        const warned = motionWarnings.length
          ? { warnings: [...(result.warnings ?? []), ...motionWarnings] as readonly Motion.IFinding[] } : {};
        if (motionErrors.length) {
          const combined: readonly Motion.IFinding[] = [
            ...motionErrors,
            ...(result.success ? [] : result.errors),
          ];
          return { success: false, value: result.value, errors: combined, ...warned };
        }
        if (!result.success && typeof source !== "string" && "type" in source) {
          const anchors: Motion.IPlacedError[] = [];
          const instances = new Map<number, number[]>();
          for (const error of result.errors) {
            const [group, rawActor, field, rawAction, key] = error.segments;
            const i = Number(rawActor);
            const j = Number(rawAction);
            if (error.kind !== "duplicate" || group !== "performers" || field !== "actions" ||
                !Number.isInteger(i) || !Number.isInteger(j) || key !== "id" || error.segments.length !== 5)
              continue;
            const actor = source.performers[i];
            if (!actor) continue;
            const authored = actor.actions[j];
            if (!authored) continue;
            let ordinals = instances.get(i);
            if (!ordinals) {
              const counts = new Map<string, number>();
              ordinals = actor.actions.map(({ program }) => {
                const count = (counts.get(program.id) ?? 0) + 1;
                counts.set(program.id, count);
                return count;
              });
              instances.set(i, ordinals);
            }
            anchors.push({ ...error, domain: "motion", kind: "parameter", performer: actor.id,
              act: authored.program.id, instance: ordinals[j]!,
              axis: "anchor", feasible: null, fix: "Give each action a unique anchor.", source: error });
          }
          if (anchors.length)
            return { ...result, ...warned, errors: [...result.errors, ...anchors] };
        }
        if (result.success || !result.errors.some((e) => e.producer === "motion.cues") ||
            (typeof source !== "string" && "read" in source)) return notes.length ? { ...result, ...warned } : result;
        const selection = select(source);
        const prefix = request.run({ selection,
          local: typeof source !== "string" && "type" in source ? source : undefined },
          (context) => readCueTracks(context.member("performance", selection.id, selection.scope)));
        if (!prefix.value?.length) return result;
        return { ...result, value: preparePerformanceReader({
          cues: prefix.value, events: [], actions: [], contacts: [], interactions: [], simulations: [], custody: [],
        }, { start: 0, end: 0 }, () => motionFailure("motion.cues", "timing", null,
          "a complete cue track", "Partial cue information cannot be played.")) };
      },
      playbackWindow: (window) => prepare(window.performance, windowDemand(window, false)),
      shapeWindow: (window) => prepare(window.performance, windowDemand(window, true)),
      extent(source, performer) {
        const result: Timing = timing(source);
        if (!result.success) return { ...result, value: null };
        if (performer === undefined)
          return { success: true, value: result.value.interval };
        const selected = [
          ...result.value.actions.filter((row) => row.performer === performer).map((
            row,
          ) => row.interval),
          ...result.value.speech?.filter((row) => row.performer === performer) ?? [],
        ];
        // A voice from outside the scene has lines and no place among the performers.
        if (!selected.length && !result.value.performers.includes(performer)) return motionFailure("motion.extent",
          "reference", performer, "a declared performer or speaker", "Nobody of this name plays or speaks.");
        return { success: true, value: selected.length === 0 ? { start: 0, end: 0 } : {
          start: selected.reduce((t, row) => Math.min(t, row.start), Infinity),
          end: selected.reduce((t, row) => Math.max(t, row.end), -Infinity),
        } };
      },
      instant(source, cue) {
        const result: Timing = timing(source);
        if (!result.success) return { ...result, value: null };
        if (
          cue.type === "speech" && typeof source !== "string" && "read" in source
        )
          return motionFailure("motion.instant", "service", cue.line, "the performance that declares the line",
            "A prepared reader keeps no spoken line. Ask for the cue by the performance itself.");
        const time: number | null = resolveInstant(result.value, cue);
        if (time !== null) return { success: true, value: time };
        const values: string[] = cue.type === "instant"
          ? result.value.actions.filter((row) => row.performer === cue.performer && row.action === cue.anchor)
            .flatMap((row) => row.instants.map((instant) => instant.name))
          : cue.type === "cue" ? result.value.cues.filter((row) => row.track === cue.track).map((
            row,
          ) => row.event)
          : cue.type === "speech" ? (result.value.speech?.filter((row) => row.performer === cue.performer)
            .map((row) => row.speech.line) ?? [])
          : result.value.interactions.filter((row) => row.kind === "hit" && row.target === cue.on).map((
            row,
          ) => row.id);
        const resultError = motionFailure("motion.instant", "reference", cue.type,
          "one resolved occurrence", "The cue is missing or ambiguous.");
        return { ...resultError, errors: resultError.errors.map((row) => ({
          ...row, feasible: { kind: "alternatives" as const, values },
        })) };
      },
      eventWindow(source, interval) {
        const result: Timing = timing(source);
        if (!result.success) return { ...result, value: null };
        const { start, end } = interval;
        if (
          !(start >= result.value.interval.start && end <= result.value.interval.end && start <= end)
        )
          return motionFailure("motion.eventWindow", "range", null, "a covered interval",
            "The event range lies outside the performance.");
        return { success: true, value: result.value.events.filter((e) =>
          e.filmSecond >= start && e.filmSecond < end) };
      },
      diagnose(source) {
        return diagnoseActions(timing(source, true));
      },
    };
  };
}
type Selection = IAutoMovieCompilerSelection<"performance">;
type Schedule = Omit<IPerformanceTiming, "tracks" | "humans" | "entities">;
type Timing = IAutoMovieResult<Schedule, IAutoMovieCompilerFinding, Schedule | null>;

type Methods = Pick<Motion["query"], "extent" | "instant" | "eventWindow" | "playbackWindow" | "shapeWindow"> &
  Pick<Motion["audit"], "stepOver" | "diagnose"> & Pick<Motion["author"], "branch"> & {
    prepare(
      source: Reader.ISource,
      demand?: Reader.IRequest,
      recording?: boolean,
    ): IAutoMovieResult<Reader, IAutoMovieCompilerFinding, null>;
    diagnostic: Motion["author"]["prepare"];
    performers(source: Reader.ISource): IAutoMovieResult<{
      readonly ids: readonly string[];
      readonly humans: readonly string[];
    }, IAutoMovieCompilerFinding, null>;
  };

function composeTransform(
  parent: IAutoMovieRigidTransform,
  local: IAutoMovieRigidTransform,
): IAutoMovieRigidTransform {
  return {
    position: V.add(
      parent.position,
      Q.rotateVector(parent.rotation, local.position),
    ),
    rotation: Q.normalize(Q.multiply(parent.rotation, local.rotation)),
  };
}

function findSiteFrame(
  frames: readonly Reader.IFrame[],
  site: string,
): IAutoMovieRigidTransform | undefined {
  for (let i = 0; i < frames.length; ++i) {
    const frame = frames[i]!;
    if (
      frame.type === "site" &&
      frame.path.length === 1 &&
      frame.path[0] === site
    )
      return { position: frame.world.translation, rotation: frame.world.rotation };
  }
  return undefined;
}

function select(source: string | Performance | Selection): Selection {
  return typeof source === "string"
    ? { target: "performance", id: source }
    : "type" in source
      ? { target: "performance", id: source.id }
      : source;
}

function locateScheduleErrors(
  errors: readonly IAutoMovieCompilerFinding[],
): readonly IAutoMovieCompilerFinding[] {
  return errors.map((error:
    IAutoMovieCompilerFinding & Pick<IScheduleFinding, "act" | "performer" | "instance" | "filmTime">) =>
    error.act !== undefined && error.performer !== undefined
      ? { ...error, location: { subject: error.performer, act: error.act,
        instance: error.instance, filmTime: error.filmTime, ...error.location } }
      : error);
}

function windowDemand(
  window: Reader.IWindow,
  display: boolean,
): Reader.IRequest {
  const { performer, interval, joints } = window;
  return {
    performers: [performer],
    interval,
    frames: joints?.map((name) => ({ type: "joint", performer, path: [name] })),
    ...(display ? { shapes: [performer], display: [performer] } : {}),
  };
}

function emptySliceSnapshot(
  slice: projectPerformerInput.ISlice,
): IPerformanceSnapshot {
  return {
    selection: slice.selection,
    releaseOnly: slice.releaseOnly,
    timing: {
      interval: { start: 0, end: 0 },
      calls: [],
      performers: [slice.row.id],
      actions: slice.ownActions,
      cues: [],
      interactions: [],
      events: [],
      tracks: slice.ownTracks,
      entities: slice.ownEntities,
      humans: slice.relevantHumans,
    },
    performers: [slice.row],
    ...(slice.ownGazes ? { gazes: slice.ownGazes } : {}),
    environment: slice.environment,
    simulations: slice.ownSimulations,
    domainActors: slice.domainActor ? [slice.row.id] : [],
    props: slice.ownProps,
    groupContacts: slice.ownGroupContacts,
    forces: slice.ownForces,
  };
}
