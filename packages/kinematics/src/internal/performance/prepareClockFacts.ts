import { AutoMovieGeometryRigidTransform as Rigid } from "@automovie/geometry";
import type { IAutoMovieCompilerFinding, IAutoMovieCompilerRequest, IAutoMovieResult } from "@automovie/interface";

import type { IClockFacts } from "./IClockFacts";
import type { clockSources } from "./clockSources";

export function prepareClockFacts(
  request: IAutoMovieCompilerRequest,
  sources: ReturnType<typeof clockSources>,
): IAutoMovieResult<IClockFacts, IAutoMovieCompilerFinding, null> {
  const measures: IClockFacts["measures"][number][] = [];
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
  return { success: true, value: { measures, stations } };
}
