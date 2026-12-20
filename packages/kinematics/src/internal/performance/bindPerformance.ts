import { AutoMovieGeometryRigidTransform as Rigid } from "@automovie/geometry";
import type {
  IAutoMovieCompilerEnvironment,
  IAutoMovieCompilerFinding,
  IAutoMovieCompilerRequest,
  IAutoMovieEnvironment,
  IAutoMovieEnvironmentCollisionShape,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieResult,
} from "@automovie/interface";

import { prepareGroupContacts } from "../group-contacts/prepareGroupContacts";
import { prepareHumanTracks } from "../human-action/prepareHumanTracks";
import { motionFailure } from "../motion/motionFailure";
import { prepareDomains, type installReplay } from "../playback/prepareDomains";
import { selectWindow } from "./selectWindow";
import type { IPerformanceSnapshot } from "./IPerformanceSnapshot";
import { MotionEnvelope } from "./MotionEnvelope";
import { prepareEntityTracks } from "./prepareEntityTracks";
import { preparePerformanceReader } from "./preparePerformanceReader";
import { preparePropSites } from "./preparePropSites";
import { prepareRootTracks } from "./prepareRootTracks";
import { prepareSubject } from "./prepareSubject";
import { retainedMotion } from "./retainedMotion";
import { type IRig, projectPolygon, rigSite } from "./retainedRigs";
import { initialCustody } from "./initialCustody";

export function bindPerformance(
  request: IAutoMovieCompilerRequest,
  snapshot: IPerformanceSnapshot,
  demand: Reader.IRequest,
  recording: boolean = false,
  replay?: ReturnType<typeof installReplay>,
): IAutoMovieResult<Reader, IAutoMovieCompilerFinding, Reader | null> {
  const { timing, environment, selection } = snapshot;
  const interval: Reader["interval"] = demand.interval ?? timing.interval;
  if (!(interval.start >= timing.interval.start && interval.end <= timing.interval.end && interval.end >= interval.start))
    return motionFailure("motion.window", "range", null,
      "an interval covered by the performance", "The requested interval is outside playback.");
  let placements: readonly IAutoMovieEnvironment.IPlacement[] = [];
  if (environment) {
    const compiled: ReturnType<IAutoMovieCompilerEnvironment["compile"]> = request.environment.compile({
      target: "environment", id: environment.id, scope: environment.type === "reference" ? environment.scope
        : [...(selection.scope ?? []), { type: "performance", id: selection.id }],
    });
    if (!compiled.success) return compiled;
    placements = compiled.value.placements;
  }
  const domains = snapshot.simulations.some((row) => row.kind !== "kinematic") ||
    snapshot.forces.length !== 0 || snapshot.props.some((row) => row.soft);
  const domainActors = new Set(snapshot.domainActors);
  const performers: Reader.ISubject[] = [];
  const rigs = new Map<string, IRig>();
  const shapes: IAutoMovieEnvironmentCollisionShape[] = [];
  const used: Set<string> = new Set();
  for (const row of snapshot.performers) {
    if (row.source.type === "placement") {
      const identity: string = JSON.stringify([row.source.path, row.source.iterations]);
      if (used.has(identity)) return motionFailure("motion.entry", "duplicate", row.id,
        "one controller per placement", "Two performers control the same placed instance.");
      used.add(identity);
    }
    const prepared = prepareSubject(request, snapshot, row, demand, placements, recording || domainActors.has(row.id));
    if (!prepared.success) return prepared;
    if (prepared.value.rig) rigs.set(row.id, prepared.value.rig);
    performers.push(prepared.value.subject);
    shapes.push(...prepared.value.shapes);
  }
  const simulations: Reader.ISimulation[] = [];
  for (const [i, window] of snapshot.simulations.entries()) {
    const duration: number = window.end - window.start;
    if (window.kind === "kinematic") {
      if (!(window.start >= 0 && duration > 0 && window.end <= timing.interval.end))
        return motionFailure("motion.simulate", "timing", i, "a covered kinematic interval",
          "The kinematic interval is outside the performance.", ["simulations", i]);
      simulations.push({ window, duration });
      continue;
    }
  }
  const ids: Set<string> = new Set(domains ? timing.performers : demand.performers ?? timing.performers);
  const plans: ReturnType<typeof prepareRootTracks>[] = [];
  for (const row of performers) {
    const tracks = prepareEntityTracks(request, row, timing);
    if (!tracks.success) return tracks;
    const rig = rigs.get(row.id);
    const animation = prepareHumanTracks(row, rig, timing.humans ?? []);
    if (!animation.success) return animation;
    plans.push(prepareRootTracks(row, shapes, timing.tracks, timing.interval, tracks.value, rig, animation.value));
  }
  const groups = snapshot.groupContacts.length ? prepareGroupContacts(snapshot, plans, rigs) : undefined;
  if (groups && !groups.success && !groups.value) return { ...groups, value: null };
  const byId = new Map(performers.map(({ id }, index) => [id, index]));
  const order = domains ? undefined : demand.performers?.map((id) => byId.get(id)!);
  const props = preparePropSites(request, snapshot);
  if (!props.success) return props;
  const custody = initialCustody(props.value, rigs, timing.interval);
  if (!custody.success) return custody;
  const reader: Reader = preparePerformanceReader({
    actions: timing.actions.filter((row) => ids.has(row.performer)),
    events: timing.events.filter((event) => ids.has(event.performer)),
    cues: timing.cues, interactions: timing.interactions,
    footfalls: plans.flatMap((plan) => plan.footfalls).filter((row) => ids.has(row.performer))
      .sort((a, b) => a.filmSecond - b.filmSecond),
    custody: custody.value, contacts: plans.flatMap((plan) => plan.contacts), simulations,
  }, domains ? timing.interval : interval, (instant) => {
    const sampled = plans.map((plan) => plan.sample(instant, groups?.value?.offsets.get(plan.id)));
    if (sampled.some((row) => row.errors?.length))
      return { success: false, value: null, errors: sampled.flatMap((row) => row.errors ?? []) };
    const rows = sampled.map((row) => {
      const { id, bones, root } = row.subject;
      const rig = rigs.get(id);
      return { ...row, subject: { ...row.subject,
        polygon: rig && bones ? projectPolygon(rig, root, bones) : null,
        bones: recording || domainActors.has(id) || demand.keypoints?.includes(id) ? bones : null,
      } };
    });
    return { success: true, value: {
      filmSecond: instant.filmSecond, performers: order
        ? order.map((index) => structuredClone(rows[index]!.subject))
        : structuredClone(rows.map((row) => row.subject)),
      shapes: structuredClone(rows.flatMap((row) => demand.shapes?.includes(row.subject.id) ? row.shapes : [])),
      flights: [], inHand: [], effects: [], groupContacts: groups?.value?.read(instant, sampled) ?? [],
    } };
  }, undefined, {
    ...props.value,
    carrier(id, site, instant, selected) {
      const rig = rigs.get(id);
      const index = byId.get(id);
      if (!rig || index === undefined) return undefined;
      const subject = selected?.bones ? selected : plans[index]!.sample(instant, groups?.value?.offsets.get(id)).subject;
      if (site === undefined) return selected?.root ?? subject.root;
      const local = subject.bones && rigSite(rig, subject.bones, site);
      return local ? Rigid.prepareCompose(selected?.root ?? subject.root)(local) : undefined;
    },
  }, undefined, rigs.size ? rigs : undefined);
  if (domains) {
    const result = prepareDomains(request, snapshot, reader, replay);
    if (!result.value) return result;
    const window = selectWindow(result.value, demand, !recording);
    if (!window.success) return window;
    const errors = [...(groups && !groups.success ? groups.errors : []), ...(result.success ? [] : result.errors)];
    return errors.length ? { success: false, errors, value: window.value } : window;
  }
  if (groups && !groups.success) return { ...groups, value: reader };
  if (!groups && !snapshot.forces.length && !snapshot.props.length)
    Object.defineProperty(reader, retainedMotion, { value: new MotionEnvelope(plans, selection) });
  return { success: true, value: reader };
}
