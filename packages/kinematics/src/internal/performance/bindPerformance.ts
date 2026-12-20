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
import type { IHumanAction } from "../human-action/IHumanAction";
import { prepareHumanTracks } from "../human-action/prepareHumanTracks";
import { motionFailure } from "../motion/motionFailure";
import { prepareDomains, type installReplay } from "../playback/prepareDomains";
import { selectWindow } from "./selectWindow";
import type { IPerformanceSnapshot } from "./IPerformanceSnapshot";
import { MotionEnvelope } from "./MotionEnvelope";
import { prepareEntityTracks } from "./prepareEntityTracks";
import { preparePropSites } from "./preparePropSites";
import { prepareRootTracks } from "./prepareRootTracks";
import { prepareSubject } from "./prepareSubject";
import { retainedMotion } from "./retainedMotion";
import { bindKinematicReader } from "./bindKinematicReader";
import type { IRig } from "./retainedRigs";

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
  if (environment && snapshot.performers.some((p) => p.source.type === "placement")) {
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
  const plans: ReturnType<typeof prepareRootTracks>[] = [];
  const pending = new Set<IHumanAction.Part>();
  for (const row of performers) {
    const tracks = prepareEntityTracks(request, row, timing);
    if (!tracks.success) return tracks;
    const rig = rigs.get(row.id);
    const animation = prepareHumanTracks(row, rig, timing.humans ?? [], pending);
    if (!animation.success) return animation;
    plans.push(prepareRootTracks(row, shapes, timing.tracks, timing.interval, tracks.value, rig, animation.value));
  }
  const groups = snapshot.groupContacts.length ? prepareGroupContacts(snapshot, plans, rigs) : undefined;
  if (groups && !groups.success && !groups.value) return { ...groups, value: null };
  const props = preparePropSites(request, snapshot);
  if (!props.success) return props;
  const resultReader = bindKinematicReader(snapshot, demand, {
    performers, plans, rigs, props: props.value, pending, groups: groups?.value ?? undefined,
    simulations, recording, domains, request,
  });
  if (!resultReader.success) return resultReader;
  const reader = resultReader.value;
  if (domains) {
    const result = prepareDomains(request, snapshot, reader, replay);
    if (!result.value) return result;
    const window = selectWindow(result.value, demand, !recording);
    if (!window.success) return window;
    const errors = [...(groups && !groups.success ? groups.errors : []), ...(result.success ? [] : result.errors)];
    return errors.length ? { success: false, errors, value: window.value } : window;
  }
  if (groups && !groups.success) return { ...groups, value: reader };
  if (!groups && !pending.size && !snapshot.forces.length && !snapshot.props.length)
    Object.defineProperty(reader, retainedMotion, { value: new MotionEnvelope(plans, selection) });
  return { success: true, value: reader };
}
