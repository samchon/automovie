import { AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import type { IAutoMovieRigidTransform as Frame, IAutoMovieVector3 as Vector } from "@automovie/interface";

import type { IHumanSelection } from "../human-selection/IHumanSelection";
import type { IAimedPoint } from "./IAimedPoint";
import type { IPerformanceCall } from "./IPerformanceCall";
import type { IPhaseRequest } from "./IPhaseRequest";
import { aimedSite } from "./aimedSite";
import { aimedFrames } from "./aimedFrames";
import { bodyAtEntry } from "./bodyAtEntry";
import { composedAtEntry } from "./composedAtEntry";
import { paceTransport } from "./paceTransport";
import { propAtEntry } from "./propAtEntry";

type Length = IPhaseRequest["sequence"]["phases"][number]["length"];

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
  // Without the earlier actions only the opening of the film is known.
  const entered = base && (!!selection || call.ordinal === 0);
  function find(point: Extract<IAimedPoint, { type: "prop" }>): { frame: Frame; aperture?: number } | undefined {
    if (base && selection) return propAtEntry(point, call, selection);
    return facts?.targets?.find((item) => item.id === point.entity && item.site === point.site &&
      ((entered && start === 0) || item.fixed));
  }
  const stations = new Map<string, Vector | undefined>();
  let body: ReturnType<typeof bodyAtEntry> | null = null;
  /** A site of the performer's own body as the action opens. */
  function own(site: string): Vector | undefined {
    if (!entered) return undefined;
    if (stations.has(site)) return stations.get(site);
    const point = entry()?.site(site)?.position;
    stations.set(site, point);
    return point;
  }
  function entry(): ReturnType<typeof bodyAtEntry> {
    if (!entered) return undefined;
    if (body === null) body = bodyAtEntry(call.performer, call, selection);
    return body;
  }
  function position(point: IAimedPoint): Vector | undefined {
    switch (point.type) {
      case "world": return point.frame.position;
      case "prop": return find(point)?.frame.position;
      case "own": return own(point.site);
      case "composed": return composedAtEntry(point, call.performer, call,
        (entity, site) => find({ type: "prop", entity, site })?.frame, entry)?.position;
    }
  }
  /** Two sites of one rigid link keep their distance wherever the prop is. */
  function rigid(from: IAimedPoint, to: IAimedPoint): number | undefined {
    if (from.type !== "prop" || to.type !== "prop" || from.entity !== to.entity) return undefined;
    const { entity } = from;
    const attachment = facts?.attachments?.find((item) => item.id === entity);
    function local(site: string | undefined): { point: Vector; rides?: string } | undefined {
      if (attachment && site === undefined) return { point: V.create() };
      const row = attachment ? attachment.sites.find((item) => item.id === site)
        : facts?.targets?.find((item) => item.id === entity && item.site === site);
      return row && { point: row.frame.position, rides: row.rides };
    }
    const a = local(from.site), b = local(to.site);
    return a && b && a.rides === b.rides ? V.distance(a.point, b.point) : undefined;
  }
  function same(a: IAimedPoint, b: IAimedPoint): boolean {
    if (a.type === "world") return b.type === "world" && a.frame === b.frame;
    if (a.type === "prop") return b.type === "prop" && a.entity === b.entity && a.site === b.site;
    if (a.type === "own") return b.type === "own" && a.site === b.site;
    return b.type === "composed" && a.target === b.target;
  }
  // An operation often returns along the same reach after its stroke.
  let previous: { point: IAimedPoint; socket: string; aperture?: number; reach: number } | undefined;
  let pair: { from: IAimedPoint; to: IAimedPoint; reach: number } | undefined;
  /** A reach whose ends cannot be placed keeps its goal for the phase clock to refuse. */
  function measure(length: Length): Length {
    if (typeof length === "number") return length;
    // Two hands that travel together end with the later one.
    if (length.type === "longest") return { ...length, of: length.of.map(measure) };
    if (length.type !== "aimed" && !(length.type === "transport" && length.pace)) return length;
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
    if (!entered || !aim) return length;
    if (!previous || previous.socket !== aim.socket || !same(previous.point, aim.point)) {
      const target = aim.point.type === "prop" ? find(aim.point) : undefined;
      const to = target ? target.frame.position : position(aim.point);
      const from = to && own(aim.socket);
      if (!from) return length;
      previous = { point: aim.point, socket: aim.socket, aperture: target?.aperture, reach: V.distance(from, to) };
    }
    if (length.type === "aimed" && typeof length.target !== "number") {
      const { aperture } = previous;
      return aperture === undefined || aperture <= 0 ? length
        : { ...length, target: aperture, reach: previous.reach };
    }
    return { ...length, reach: previous.reach };
  }
  return { ...sequence, phases: sequence.phases.map((phase) => ({ ...phase, length: measure(phase.length) })) };
}
