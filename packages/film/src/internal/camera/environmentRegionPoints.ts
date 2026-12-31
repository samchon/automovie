import type {
  IAutoMovieEnvironment,
  IAutoMovieEnvironmentAnchor,
  IAutoMovieVector3,
  IAutoMovieWorldBounds,
} from "@automovie/interface";

/**
 * Build a lookup from environment anchor, region or placement paths to world
 * observation points for shot framing and sight checks.
 *
 * Uses segment-exact canonical keys so embedded slashes inside one literal
 * segment never collide with multi-segment paths.
 */
export function environmentRegionPoints(
  props: environmentRegionPoints.IProps,
): (path: readonly [string, ...string[]]) => readonly IAutoMovieVector3[] | null {
  const index: Map<string, readonly IAutoMovieVector3[]> = new Map();

  for (const anchor of props.anchors ?? []) {
    if (!anchor.path?.length || !anchor.frame?.position) continue;
    const key: string = pathKey(anchor.path);
    if (!index.has(key)) index.set(key, [anchor.frame.position]);
  }

  for (const region of props.regions ?? []) {
    if (!region.path?.length || !region.bounds) continue;
    const key: string = pathKey(region.path);
    if (!index.has(key)) index.set(key, boundsCorners(region.bounds));
  }

  for (const placement of props.placements ?? []) {
    if (!placement.path?.length) continue;
    const key: string = pathKey(placement.path);
    if (index.has(key)) continue;
    if (placement.bounds) {
      index.set(key, boundsCorners(placement.bounds));
    } else if (placement.frame?.position) {
      index.set(key, [placement.frame.position]);
    }
  }

  return (
    path: readonly [string, ...string[]],
  ): readonly IAutoMovieVector3[] | null => index.get(pathKey(path)) ?? null;
}

export namespace environmentRegionPoints {
  /** One named environment region with world rest bounds. */
  export interface IRegionEntry {
    readonly path: readonly [string, ...string[]];
    readonly bounds: IAutoMovieWorldBounds;
  }

  /** Environment sources queried by path for shot region subjects. */
  export interface IProps {
    readonly anchors?: readonly IAutoMovieEnvironmentAnchor[];
    readonly regions?: readonly IRegionEntry[];
    readonly placements?: readonly IAutoMovieEnvironment.IPlacement[];
  }
}

function pathKey(path: readonly string[]): string {
  return JSON.stringify(path);
}

function boundsCorners(
  bounds: IAutoMovieWorldBounds,
): readonly IAutoMovieVector3[] {
  const { min, max } = bounds;
  if (min.x === max.x && min.y === max.y && min.z === max.z) {
    return [{ x: min.x, y: min.y, z: min.z }];
  }
  return [
    { x: min.x, y: min.y, z: min.z },
    { x: max.x, y: min.y, z: min.z },
    { x: min.x, y: max.y, z: min.z },
    { x: max.x, y: max.y, z: min.z },
    { x: min.x, y: min.y, z: max.z },
    { x: max.x, y: min.y, z: max.z },
    { x: min.x, y: max.y, z: max.z },
    { x: max.x, y: max.y, z: max.z },
  ];
}
