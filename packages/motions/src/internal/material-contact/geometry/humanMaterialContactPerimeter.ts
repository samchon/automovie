import { AutoMovieEngineMath } from "@automovie/engine";
import type {
  IAutoMovieAffordance,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * The finite perimeter in the site's own frame, when the site defines one.
 */
export function humanMaterialContactPerimeter(
  named: IAutoMovieAffordance,
): readonly IAutoMovieVector3[] | undefined {
  const points: readonly IAutoMovieVector3[] | null | undefined =
    named.outline ??
    (named.extent === null
      ? null
      : AutoMovieEngineMath.prepareConvexHull2D()(named.extent));
  const scale: IAutoMovieVector3 = named.frame.scale;
  if (points !== null && points !== undefined && points.length >= 3)
    return points.map(
      (point: IAutoMovieVector3): IAutoMovieVector3 => ({
        x: point.x * scale.x,
        y: 0,
        z: point.z * scale.z,
      }),
    );
  if (named.width === undefined || named.depth === undefined) return undefined;
  const half: number = (named.width * scale.x) / 2;
  const depth: number = named.depth * scale.z;
  const start: number = named.kind === "seat" ? -depth : -depth / 2;
  const end: number = named.kind === "seat" ? 0 : depth / 2;
  return [
    { x: -half, y: 0, z: start },
    { x: half, y: 0, z: start },
    { x: half, y: 0, z: end },
    { x: -half, y: 0, z: end },
  ];
}
