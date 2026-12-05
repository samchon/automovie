import type { IAutoMovieCurveBoundary64, IAutoMovieCurveBoundaryEdge64 } from "@automovie/interface";
import { AutoMovieEngineCurveParentContext } from "../../../geometry/AutoMovieEngineCurveParentContext";
import type { AutoMovieEngineCurveAssembly64 } from "../../../geometry/AutoMovieEngineCurveAssembly64";

/**
 * Run each assembly region after its incoming boundaries are published.
 *
 * Invalid graphs, publication failures and callback errors throw without a
 * partial result.
 */
export function generate<
  T extends IRegionResult,
>(
  props: IProps<T>,
): IResult<T> {
  const context: AutoMovieEngineCurveParentContext = new AutoMovieEngineCurveParentContext(
    props.frames,
    props.edges,
  );
  const pending: Map<string, IFactory<T>> = new Map();
  const regions: Map<string, T> = new Map();
  const operators: Map<string, AutoMovieEngineCurveParentContext.IPublication> =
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
        const operator: AutoMovieEngineCurveParentContext.IPublication = context.publish(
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

type IProps<T extends IRegionResult> = AutoMovieEngineCurveAssembly64.IProps<T>;

type IFactory<T extends IRegionResult> = AutoMovieEngineCurveAssembly64.IFactory<T>;

type IRegionResult = AutoMovieEngineCurveAssembly64.IRegionResult;

type IResult<T extends IRegionResult> = AutoMovieEngineCurveAssembly64.IResult<T>;
