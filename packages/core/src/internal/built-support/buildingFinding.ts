import type {
  IAutoMovieBuiltElement,
  IAutoMovieBuiltFloatingBody,
  IAutoMovieBuiltPlacementBodyLocator,
  IAutoMovieSetPieceSupport,
} from "@automovie/interface";

/*
 * One building body's finding from its sweep's floating and unresolved lists.
 */
export function buildingFinding(
  node: string,
  element: IAutoMovieBuiltElement,
  floating: readonly IAutoMovieBuiltFloatingBody[],
  unresolved: readonly IAutoMovieBuiltPlacementBodyLocator[],
): IAutoMovieSetPieceSupport {
  if (
    unresolved.some(
      (body: IAutoMovieBuiltPlacementBodyLocator): boolean =>
        body.id === element.id,
    )
  )
    return { node, status: "unresolved", gap: null, support: null };
  const body: IAutoMovieBuiltFloatingBody | undefined = floating.find(
    (candidate: IAutoMovieBuiltFloatingBody): boolean =>
      candidate.body.id === element.id,
  );
  if (body === undefined)
    return { node, status: "resting", gap: null, support: null };
  return {
    node,
    status: "floating",
    gap: body.below?.clearance ?? null,
    support: body.below?.body.id ?? null,
  };
}
