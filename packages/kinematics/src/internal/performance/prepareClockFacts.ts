import { AutoMovieGeometryRigidTransform as Rigid } from "@automovie/geometry";
import type { IAutoMovieCompilerFinding, IAutoMovieCompilerRequest, IAutoMovieResult } from "@automovie/interface";

import { humanSocket } from "./humanSocket";
import type { IClockFacts } from "./IClockFacts";
import type { clockSources } from "./clockSources";

export function prepareClockFacts(
  request: IAutoMovieCompilerRequest,
  sources: ReturnType<typeof clockSources>,
): IAutoMovieResult<IClockFacts, IAutoMovieCompilerFinding, null> {
  const measures: IClockFacts["measures"][number][] = [];
  const bars: NonNullable<IClockFacts["bars"]>[number][] = [];
  for (const { actor, id, scope, bar } of sources.people) {
    if (!bar) continue;
    const source = { target: "human" as const, id, scope };
    const body = request.model.product(source, { type: "humanoid" });
    if (!body.success) return body;
    const sites = [];
    for (const site of ["gripLeft", "gripRight"] as const) {
      const socket = request.model.product(source, { type: "humanoidSite", site });
      if (!socket.success) return socket;
      sites.push({ name: site, ...humanSocket(socket.value) });
    }
    bars.push({ actor, skeleton: body.value.skeleton, sites });
  }
  const stations: IClockFacts["stations"][number][] = [];
  for (const { actor, id, scope, dimensions } of sources.people) for (const name of dimensions) {
    const value = request.model.product({ target: "human", id, scope }, { type: "bodyMeasure", name });
    if (!value.success) return value;
    measures.push({ actor, name, value: value.value });
  }
  for (const { id, frame, model, sites: selected } of sources.props) {
    stations.push({ id, frame });
    if (!model || !selected.length) continue;
    const sites = request.model.product(model, { type: "affordances" });
    if (!sites.success) return sites;
    const place = Rigid.prepareCompose(frame);
    for (const site of sites.value) if (selected.includes(site.id)) stations.push({ id, site: site.id,
      frame: place({ position: site.frame.translation, rotation: site.frame.rotation }) });
  }
  return { success: true, value: { measures, stations, ...(bars.length && { bars }) } };
}
