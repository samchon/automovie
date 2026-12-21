import { AutoMovieGeometryRigidTransform as Rigid, AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import type { IAutoMovieResolvedBones, IAutoMovieRigidTransform } from "@automovie/interface";

import type { IHumanSelection } from "../human-selection/IHumanSelection";
import type { IPerformanceCall } from "./IPerformanceCall";
import type { IPhaseRequest } from "./IPhaseRequest";
import { aimedSite } from "./aimedSite";
import { aimedFrames } from "./aimedFrames";
import { attachmentAtEntry } from "./attachmentAtEntry";
import { rigSite } from "./retainedRigs";
import { stationaryTake } from "./stationaryTake";

/** Project initial action targets once, before keying the phase clock. */
export function measureAimedSites(
  sequence: IPhaseRequest["sequence"],
  call: IPerformanceCall,
  start: number,
  selection?: IHumanSelection,
): IPhaseRequest["sequence"] {
  if (call.action.overlay !== undefined) return sequence;
  const targets = call.facts?.targets ?? [];
  const taken = call.ordinal === 1 && selection ? stationaryTake(selection) : undefined;
  const entered = call.ordinal === 0 || !!taken;
  const initial = entered && (start === 0 || !!taken);
  type Target = typeof targets[number];
  type Point = NonNullable<ReturnType<typeof aimedFrames>>["from"];
  function find({ entity, site }: { entity: string; site?: string }): Target | undefined {
    const attachments = call.facts?.attachments;
    let attachment: NonNullable<typeof attachments>[number] | undefined;
    if (attachments) {
      for (let i = 0; i < attachments.length; ++i) {
        if (attachments[i]!.id === entity) {
          attachment = attachments[i]!;
          break;
        }
      }
    }
    if (!attachment || !selection) {
      for (let i = 0; i < targets.length; ++i) {
        const item = targets[i]!;
        if (item.id === entity && item.site === site && (initial || item.fixed)) return item;
      }
      return undefined;
    }
    const frame = attachmentAtEntry(attachment, call, selection);
    if (!frame) return;
    if (site === undefined) return { id: entity, frame, fixed: false };
    let local: (typeof attachment.sites)[number] | undefined;
    for (let i = 0; i < attachment.sites.length; ++i) {
      if (attachment.sites[i]!.id === site) {
        local = attachment.sites[i]!;
        break;
      }
    }
    return local && { id: entity, site, frame: Rigid.prepareCompose(frame)(local.frame),
      aperture: local.aperture, fixed: false };
  }
  const frameOf = (point: Point) => point.frame ?? find(point)?.frame;
  const same = (a: Point, b: Point) => a.frame === b.frame && a.entity === b.entity && a.site === b.site;
  let bones: IAutoMovieResolvedBones | undefined;
  let body: ReturnType<NonNullable<IPerformanceCall["bar"]>>;
  let place: ReturnType<typeof Rigid.preparePoint> | undefined;
  let origin: { socket: string; point: IAutoMovieRigidTransform["position"] } | undefined;
  let phases: IPhaseRequest["sequence"]["phases"][number][] | undefined;
  // An operation often returns along the same reach after its stroke.
  let previous: { target: Target; socket: string; reach: number } | undefined;
  let pair: { from: Point; to: Point; reach: number } | undefined;
  for (let i = 0; i < sequence.phases.length; ++i) {
    const phase = sequence.phases[i]!;
    const { length } = phase;
    if (!length || typeof length === "number" ||
        (length.type !== "aimed" && !(length.type === "transport" && length.pace))) continue;
    const frames = aimedFrames(length);
    if (frames) {
      if (!pair || !same(pair.from, frames.from) || !same(pair.to, frames.to)) {
        const from = frameOf(frames.from), to = frameOf(frames.to);
        if (!from || !to) continue;
        pair = { ...frames, reach: V.distance(from.position, to.position) };
      }
      phases ??= [...sequence.phases];
      phases[i] = { ...phase, length: { ...length, reach: pair.reach } };
      continue;
    }
    const aim = aimedSite(length);
    if (!entered || !aim || taken === aim.side) continue;
    const target: Target | undefined =
      previous?.target.id === aim.entity && previous.target.site === aim.site
        ? previous.target : find(aim);
    if (!target) continue;
    let measured = length;
    if (length.type === "aimed" && typeof length.target !== "number") {
      const width = target.aperture;
      if (width === undefined || width <= 0) continue;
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
