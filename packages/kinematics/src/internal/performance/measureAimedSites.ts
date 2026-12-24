import {
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieRigidTransform as Frame,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import type { IHumanSelection } from "../human-selection/IHumanSelection";
import type { IAimedPoint } from "./IAimedPoint";
import type { IPerformanceCall } from "./IPerformanceCall";
import type { IPhaseRequest } from "./IPhaseRequest";
import { aimedFrames } from "./aimedFrames";
import { aimedSite } from "./aimedSite";
import { attachmentAtEntry } from "./attachmentAtEntry";
import { paceTransport } from "./paceTransport";
import { rigSite } from "./retainedRigs";
import { stationaryTake } from "./stationaryTake";

/** Pace free movements and measure the distances of reaches once, before keying the phase clock. */
export function measureAimedSites(
  authored: IPhaseRequest["sequence"],
  call: IPerformanceCall,
  start: number,
  selection?: IHumanSelection,
): IPhaseRequest["sequence"] {
  const sequence = paceTransport(authored, () => call.transport);
  const { facts } = call;
  const base = call.action.overlay === undefined;
  const taken = base && call.ordinal === 1 && selection
    ? stationaryTake(selection)
    : undefined;
  const entered = base && (call.ordinal === 0 || !!taken);
  const initial = entered && (start === 0 || !!taken);
  function find(
    { entity, site }: Extract<IAimedPoint, { type: "prop" }>,
  ): { frame: Frame; aperture?: number } | undefined {
    const attachment = facts?.attachments?.find((item) => item.id === entity);
    if (!attachment)
      return facts?.targets?.find((item) => item.id === entity && item.site === site && (initial || item.fixed));
    const frame = base && selection
      ? attachmentAtEntry(attachment, call, selection)
      : undefined;
    if (!frame || site === undefined) return frame && { frame };
    const local = attachment.sites.find((item) => item.id === site);
    return local &&
      { frame: Rigid.prepareCompose(frame)(local.frame), aperture: local.aperture };
  }
  const stations = new Map<string, Vector | undefined>();
  let body: ((site: string) => Vector | undefined) | null | undefined;
  /** A site of the performer's own body in its entered pose. */
  function own(site: string): Vector | undefined {
    if (stations.has(site)) return stations.get(site);
    if (body === undefined) {
      const root = call.entry?.();
      const bar = root && call.bar?.();
      if (root && bar?.rig.resolve && bar.rig.skeleton) {
        const { rig } = bar;
        const bones = bar.bones ??
          rig.resolve!({ skeleton: rig.skeleton!.id, root: null, joints: [...bar.joints] });
        const place = Rigid.preparePoint(root);
        body = (name) => {
          const local = rigSite(rig, bones, name);
          return local && place(local.position);
        };
      } else body = null;
    }
    const point = body?.(site);
    stations.set(site, point);
    return point;
  }
  function position(point: IAimedPoint): Vector | undefined {
    if (point.type === "world") return point.frame.position;
    if (point.type === "prop") return find(point)?.frame.position;
    // A closing hand has moved its own arm since the entered pose.
    return entered && !taken ? own(point.site) : undefined;
  }
  /** Two sites of one rigid link keep their distance wherever the prop is. */
  function rigid(from: IAimedPoint, to: IAimedPoint): number | undefined {
    if (from.type !== "prop" || to.type !== "prop" || from.entity !== to.entity)
      return undefined;
    const { entity } = from;
    const attachment = facts?.attachments?.find((item) => item.id === entity);
    function local(
      site: string | undefined,
    ): { point: Vector; rides?: string } | undefined {
      if (attachment && site === undefined) return { point: V.create() };
      const row = attachment
        ? attachment.sites.find((item) => item.id === site)
        : facts?.targets?.find(
            (item) => item.id === entity && item.site === site,
          );
      return row && { point: row.frame.position, rides: row.rides };
    }
    const a = local(from.site), b = local(to.site);
    return a && b && a.rides === b.rides
      ? V.distance(a.point, b.point)
      : undefined;
  }
  function same(a: IAimedPoint, b: IAimedPoint): boolean {
    if (a.type === "world") return b.type === "world" && a.frame === b.frame;
    if (a.type === "prop")
      return b.type === "prop" &&
      a.entity === b.entity &&
      a.site === b.site;
    return b.type === "own" && a.site === b.site;
  }
  // An operation often returns along the same reach after its stroke.
  let previous: { point: IAimedPoint; socket: string; aperture?: number; reach: number } | undefined;
  let pair: { from: IAimedPoint; to: IAimedPoint; reach: number } | undefined;
  /** A reach whose ends cannot be placed keeps its goal for the phase clock to refuse. */
  function measure(length: Length): Length {
    if (typeof length === "number") return length;
    // Two hands that travel together end with the later one.
    if (length.type === "longest")
      return { ...length, of: length.of.map(measure) };
    if (
      length.type !== "aimed" &&
      !(length.type === "transport" &&
      length.pace)
    )
      return length;
    const frames = aimedFrames(length);
    if (frames) {
      if (!pair || !same(pair.from, frames.from) || !same(pair.to, frames.to)) {
        let reach = rigid(frames.from, frames.to);
        if (reach === undefined) {
          const from = position(frames.from), to = from && position(frames.to);
          if (!from || !to) return length;
          reach = V.distance(from, to);
        }
        pair = { ...frames, reach };
      }
      return { ...length, reach: pair.reach };
    }
    const aim = aimedSite(length);
    if (!entered || !aim || taken === aim.side) return length;
    if (
      !previous ||
      previous.socket !== aim.socket ||
      !same(previous.point, aim.point)
    ) {
      const target = aim.point.type === "prop" ? find(aim.point) : undefined;
      const to = target ? target.frame.position : position(aim.point);
      const from = to && own(aim.socket);
      if (!from) return length;
      previous =
        { point: aim.point, socket: aim.socket, aperture: target?.aperture, reach: V.distance(from, to) };
    }
    if (length.type === "aimed" && typeof length.target !== "number") {
      const { aperture } = previous;
      return aperture === undefined || aperture <= 0
        ? length
        : { ...length, target: aperture, reach: previous.reach };
    }
    return { ...length, reach: previous.reach };
  }
  return {
    ...sequence,
    phases: sequence.phases.map((phase) => ({
      ...phase,
      length: measure(phase.length),
    })),
  };
}

type Length = IPhaseRequest["sequence"]["phases"][number]["length"];
