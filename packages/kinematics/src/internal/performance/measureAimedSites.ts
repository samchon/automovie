import { AutoMovieGeometryRigidTransform as Rigid, AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import type { IAutoMovieResolvedBones, IAutoMovieRigidTransform } from "@automovie/interface";

import type { IHumanSelection } from "../human-selection/IHumanSelection";
import type { IPerformanceCall } from "./IPerformanceCall";
import type { IPhaseRequest } from "./IPhaseRequest";
import { aimedSite } from "./aimedSite";
import { aimedFrames } from "./aimedFrames";
import { rigSite } from "./retainedRigs";
import { stationaryTake } from "./stationaryTake";

/** Project initial action targets once, before keying the phase clock. */
export function measureAimedSites(
  sequence: IPhaseRequest["sequence"],
  call: IPerformanceCall,
  start: number,
  selection?: IHumanSelection,
): IPhaseRequest["sequence"] {
  const targets = call.facts?.targets;
  if (!targets || call.action.overlay !== undefined || call.ordinal > 1) return sequence;
  const taken = call.ordinal === 1 && selection ? stationaryTake(selection) : undefined;
  if (call.ordinal !== 0 && !taken) return sequence;
  const initial = start === 0 || !!taken;
  type Target = typeof targets[number];
  const find = ({ entity, site }: { entity: string; site?: string }) =>
    targets.find((item) => item.id === entity && item.site === site && (initial || item.fixed));
  let bones: IAutoMovieResolvedBones | undefined;
  let body: ReturnType<NonNullable<IPerformanceCall["bar"]>>;
  let place: ReturnType<typeof Rigid.preparePoint> | undefined;
  let origin: { socket: string; point: IAutoMovieRigidTransform["position"] } | undefined;
  let phases: IPhaseRequest["sequence"]["phases"][number][] | undefined;
  // An operation often returns along the same reach after its stroke.
  let previous: { target: Target; socket: string; reach: number } | undefined;
  let pair: { from: Target; to: Target; reach: number } | undefined;
  for (const [i, phase] of sequence.phases.entries()) {
    const { length } = phase;
    if (typeof length === "number" ||
        (length.type !== "aimed" && !(length.type === "transport" && length.pace))) continue;
    const frames = aimedFrames(length);
    if (frames) {
      if (!pair || pair.from.id !== frames.from.entity || pair.from.site !== frames.from.site ||
          pair.to.id !== frames.to.entity || pair.to.site !== frames.to.site) {
        const from = find(frames.from);
        const to = find(frames.to);
        if (!from || !to) continue;
        pair = { from, to, reach: V.distance(from.frame.position, to.frame.position) };
      }
      phases ??= [...sequence.phases];
      phases[i] = { ...phase, length: { ...length, reach: pair.reach } };
      continue;
    }
    const aim = aimedSite(length);
    if (!aim || taken === aim.side) continue;
    const target: Target | undefined =
      previous?.target.id === aim.entity && previous.target.site === aim.site
        ? previous.target : find(aim);
    if (!target) continue;
    let measured = length;
    if (length.type === "aimed" && typeof length.target !== "number") {
      const width = target.aperture;
      if (width === undefined || !(width > 0)) continue;
      measured = { ...length, target: width };
    }
    if (previous?.target !== target || previous.socket !== aim.socket) {
      if (origin?.socket !== aim.socket) {
        if (!place) {
          const root = call.entry?.();
          if (!root) break;
          place = Rigid.preparePoint(root);
        }
        body ??= call.bar?.();
        if (!body?.rig.resolve || !body.rig.skeleton) break;
        bones ??= body.bones ?? body.rig.resolve({ skeleton: body.rig.skeleton.id, root: null, joints: [...body.joints] });
        const source = rigSite(body.rig, bones, aim.socket);
        if (!source) continue;
        origin = { socket: aim.socket, point: place(source.position) };
      }
      const reach: number = V.distance(origin.point, target.frame.position);
      previous = { target, socket: aim.socket, reach };
    }
    phases ??= [...sequence.phases];
    phases[i] = { ...phase, length: { ...measured, reach: previous.reach } };
  }
  return phases ? { ...sequence, phases } : sequence;
}
