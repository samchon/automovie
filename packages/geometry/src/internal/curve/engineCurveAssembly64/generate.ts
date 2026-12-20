import type {
  IAutoMovieCurveBoundary64,
  IAutoMovieCurveBoundaryEdge64,
} from "@automovie/interface";

import type { AutoMovieGeometryCurveAssembly64 } from "../../../geometry/curve/AutoMovieGeometryCurveAssembly64";
import { AutoMovieGeometryCurveParentContext } from "../../../geometry/curve/AutoMovieGeometryCurveParentContext";

/**
 * Run each assembly region after its incoming boundaries are published.
 *
 * Invalid graphs, publication failures and callback errors throw without a
 * partial result.
 */
export function generate<
  T extends AutoMovieGeometryCurveAssembly64.IRegionResult,
>(
  props: AutoMovieGeometryCurveAssembly64.IProps<T>,
): AutoMovieGeometryCurveAssembly64.IResult<T> {
  const context: AutoMovieGeometryCurveParentContext = new AutoMovieGeometryCurveParentContext(
    props.frames,
    props.edges,
  );
  const pending: Map<string, AutoMovieGeometryCurveAssembly64.IFactory<T>> = new Map();
  const regions: Map<string, T> = new Map();
  const operators: Map<string, AutoMovieGeometryCurveParentContext.IPublication> =
    new Map();
  for (const factory of props.factories) {
    if (!factory.region || pending.has(factory.region))
      throw new Error("Unique regional factories required");
    pending.set(factory.region, factory);
  }
  for (const edge of props.edges)
    if (!pending.has(edge.ownerRegion) || !pending.has(edge.consumerRegion))
      throw new Error("Every declared edge needs both actual factories");
  while (pending.size !== 0) {
    let progressed: boolean = false;
    for (const [name, factory] of pending) {
      const incoming: readonly IAutoMovieCurveBoundaryEdge64[] =
        props.edges.filter(
          (edge: IAutoMovieCurveBoundaryEdge64): boolean =>
            edge.consumerRegion === name,
        );
      if (
        !incoming.every((edge: IAutoMovieCurveBoundaryEdge64): boolean =>
          operators.has(edge.id),
        )
      )
        continue;
      const upstream: Map<string, IAutoMovieCurveBoundary64> = new Map();
      for (const edge of incoming)
        upstream.set(
          edge.id,
          context.bind(name, edge.consumerBone, operators.get(edge.id)!),
        );
      const generated: T = factory.construct(context, upstream);
      const outgoing: readonly IAutoMovieCurveBoundaryEdge64[] =
        props.edges.filter(
          (edge: IAutoMovieCurveBoundaryEdge64): boolean =>
            edge.ownerRegion === name,
        );
      if (generated.boundaries.length !== outgoing.length)
        throw new Error(
          "A regional factory must publish every owned boundary exactly once",
        );
      for (const boundary of generated.boundaries) {
        const operator: AutoMovieGeometryCurveParentContext.IPublication = context.publish(
          name,
          boundary.bone,
          boundary.value,
        );
        operators.set(boundary.value.id, operator);
      }
      regions.set(name, generated);
      pending.delete(name);
      progressed = true;
    }
    if (!progressed)
      throw new Error("Cyclic or unresolved regional owner dependencies");
  }
  return { context, regions, operators };
}
