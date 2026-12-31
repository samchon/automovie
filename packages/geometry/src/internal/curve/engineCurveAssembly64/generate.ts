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
  for (const { name, incoming, owned } of orderRegions([...pending.keys()], props.edges)) {
    const upstream: Map<string, IAutoMovieCurveBoundary64> = new Map();
    for (const edge of incoming)
      upstream.set(
        edge.id,
        context.bind(name, edge.consumerBone, operators.get(edge.id)!),
      );
    const generated: T = pending.get(name)!.construct(context, upstream);
    if (generated.boundaries.length !== owned)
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
  }
  return { context, regions, operators };
}

/** A region with the edges that it needs and the number that it owns. */
interface IRegion {
  readonly name: string;
  readonly incoming: IAutoMovieCurveBoundaryEdge64[];
  owned: number;
}

/**
 * Order the regions so that each owner stands before its consumers.
 *
 * The order is that of passes over the declared list, each of which takes every region whose owners
 * are done. A consumer declared after its last owner falls into the same pass, any other one into
 * the next.
 */
function orderRegions(
  names: readonly string[],
  edges: readonly IAutoMovieCurveBoundaryEdge64[],
): readonly IRegion[] {
  const regions: IRegion[] = names.map((name): IRegion => ({ name, incoming: [], owned: 0 }));
  const places: ReadonlyMap<string, number> = new Map(names.map((name, place) => [name, place]));
  const consumers: number[][] = names.map((): number[] => []);
  const waiting: number[] = names.map((): number => 0);
  for (const edge of edges) {
    const owner: number = places.get(edge.ownerRegion)!;
    const consumer: number = places.get(edge.consumerRegion)!;
    ++regions[owner]!.owned;
    regions[consumer]!.incoming.push(edge);
    consumers[owner]!.push(consumer);
    ++waiting[consumer]!;
  }
  const passes: number[] = names.map((): number => 0);
  const ready: number[] = [...names.keys()].filter((place) => waiting[place] === 0);
  for (const owner of ready)
    for (const consumer of consumers[owner]!) {
      passes[consumer] = Math.max(
        passes[consumer]!,
        passes[owner]! + (consumer > owner ? 0 : 1),
      );
      if ((--waiting[consumer]!) === 0) ready.push(consumer);
    }
  if (ready.length !== names.length)
    throw new Error("Cyclic or unresolved regional owner dependencies");
  return ready
    .sort((a, b): number => passes[a]! - passes[b]! || a - b)
    .map((place): IRegion => regions[place]!);
}
