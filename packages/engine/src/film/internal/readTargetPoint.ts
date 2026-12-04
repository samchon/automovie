import type {
  IAutoMovieActionTarget,
  IAutoMovieVector3,
} from "@automovie/interface";

import { resolvedPerformShotPoint } from "./resolvedPerformShotPoint";

/** Read only the placements named by a positional target. */
export function readTargetPoint(
  target: IAutoMovieActionTarget,
  pointOf: (node: string) => IAutoMovieVector3 | undefined,
  formations?: ReadonlyMap<string, IAutoMovieVector3>,
): IAutoMovieVector3 | null {
  if (target.kind === "node") return pointOf(target.node) ?? null;
  if (target.kind === "point") return target.point;
  if (target.kind !== "group") return null;
  const nodes: readonly string[] = target.nodes;
  const units: readonly string[] = target.formations ?? [];
  return resolvedPerformShotPoint.readPerformShotCentroid(
    nodes.length + units.length,
    (index) =>
      index < nodes.length
        ? pointOf(nodes[index]!)
        : formations?.get(units[index - nodes.length]!),
  );
}
