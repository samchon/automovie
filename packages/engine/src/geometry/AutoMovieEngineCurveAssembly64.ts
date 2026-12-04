import type {
  IAutoMovieCurveBoundary64,
  IAutoMovieCurveBoundaryEdge64,
  IAutoMovieCurveHierarchyFrame64,
} from "@automovie/interface";

import { AutoMovieEngineCurveParentContext } from "./AutoMovieEngineCurveParentContext";

/** Assemble procedural curve regions that share named boundaries. */
export namespace AutoMovieEngineCurveAssembly64 {
  /**
   * Run each region after its incoming boundaries are published. Invalid
   * graphs, publication failures and callback errors throw without returning
   * a partial assembly. Callers own any callback side effects.
   */
  export function generate<
    T extends AutoMovieEngineCurveAssembly64.IRegionResult,
  >(
    props: AutoMovieEngineCurveAssembly64.IProps<T>,
  ): AutoMovieEngineCurveAssembly64.IResult<T> {
    const context: AutoMovieEngineCurveParentContext = new AutoMovieEngineCurveParentContext(
      props.frames,
      props.edges,
    );
    const pending: Map<string, AutoMovieEngineCurveAssembly64.IFactory<T>> = new Map();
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

  /** Inputs and factories for one assembly. */
  export interface IProps<T extends IRegionResult> {
    /** Local rigid frames, with each parent before its children. */
    frames: readonly IAutoMovieCurveHierarchyFrame64[];

    /** Directed boundary edges, each connecting two declared factories. */
    edges: readonly IAutoMovieCurveBoundaryEdge64[];

    /** Region callbacks retaining their concrete result type. */
    factories: readonly IFactory<T>[];
  }

  /** A factory with one unique caller-defined region key. */
  export interface IFactory<T extends IRegionResult> {
    /** Region key used by its incoming and outgoing edges. */
    region: string;

    /** Construct this region from the resolved frames and upstream boundaries. */
    construct(
      context: AutoMovieEngineCurveParentContext,
      upstream: ReadonlyMap<string, IAutoMovieCurveBoundary64>,
    ): T;
  }

  /** Every boundary owned by a generated region. */
  export interface IRegionResult {
    /** Each owned boundary with the node that generated it. */
    boundaries: readonly IOwnedBoundary[];
  }

  /** A generated boundary and the node whose chart produced it. */
  export interface IOwnedBoundary {
    /** Node authenticated against the routing edge when publishing. */
    bone: string;

    /** Complete section and longitudinal first-variation coefficients. */
    value: IAutoMovieCurveBoundary64;
  }

  /** Completed region assembly and its boundary publication authority. */
  export interface IResult<T extends IRegionResult> {
    /** Resolved hierarchy and authentic boundary binder used by the factories. */
    context: AutoMovieEngineCurveParentContext;

    /** Original factory results keyed by region. */
    regions: ReadonlyMap<string, T>;

    /** Original publication tokens keyed by boundary ID. */
    operators: ReadonlyMap<string, AutoMovieEngineCurveParentContext.IPublication>;
  }
}
