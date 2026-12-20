import type { IAutoMoviePerformanceReader as Reader } from "@automovie/interface";

import { sampledMaterial } from "./sampledMaterial";
import type { MaterialProjection } from "./MaterialProjection";

/** A material point has no roll unless an oriented site supplies it. */
export function sampleProp(
  reader: Reader, sample: Reader.ISample, instant: Reader.IInstant, id: string, site?: string,
): ReturnType<MaterialProjection> {
  const prepared: Reader & { readonly [sampledMaterial]?: MaterialProjection } = reader;
  const project = prepared[sampledMaterial];
  if (project) return project(sample, instant, id, site);
  const frame = reader.prop(id, instant, site);
  return frame.success ? frame.value : null;
}
