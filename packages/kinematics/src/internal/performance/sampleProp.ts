import type {
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieRigidTransform as Frame,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

export const sampledMaterial: unique symbol = Symbol("sampledMaterial");

export type MaterialProjection = (
  sample: Reader.ISample, instant: Reader.IInstant, id: string, site?: string,
) => Frame | { point: Vector; normal: Vector } | null;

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
