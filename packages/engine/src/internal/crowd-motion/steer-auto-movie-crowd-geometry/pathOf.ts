import type { IAutoMovieVector3 } from "@automovie/interface";
import { AutoMovieEngineKeyframeSearch } from "../../../math/AutoMovieEngineKeyframeSearch";

import type { IAgent as ISteerAutoMovieCrowdGeometryAgent } from "./IAgent";
import type { IPath as ISteerAutoMovieCrowdGeometryPath } from "./IPath";
import type { IPathSegment as ISteerAutoMovieCrowdGeometryPathSegment } from "./IPathSegment";

/**
 * Prepare the arc and directions from an agent's start through its goals.
 */
export function pathOf(agent: ISteerAutoMovieCrowdGeometryAgent): ISteerAutoMovieCrowdGeometryPath {
  const segments: ISteerAutoMovieCrowdGeometryPathSegment[] = [];
  const stretches: ISteerAutoMovieCrowdGeometryPathSegment[] = [];
  let a: IAutoMovieVector3 = agent.at;
  let arc: number = 0;
  for (const b of agent.goal) {
    const deltaX: number = b.x - a.x;
    const deltaZ: number = b.z - a.z;
    const next: number = arc + Math.hypot(deltaX, deltaZ);
    // Keep the arc subtraction's rounding for short segments late in a path.
    const length: number = next - arc;
    const segment: ISteerAutoMovieCrowdGeometryPathSegment = {
      x: a.x,
      z: a.z,
      deltaX,
      deltaZ,
      dx: length < 1e-12 ? 0 : deltaX / length,
      dz: length < 1e-12 ? 0 : deltaZ / length,
      start: arc,
      length,
    };
    segments.push(segment);
    if (!(length < 1e-12)) stretches.push(segment);
    a = b;
    arc = next;
  }
  // As in Godot's Curve3D::_find_interval (scene/resources/curve.cpp),
  // bisect the baked distances. An exact arc uses the preceding segment,
  // including the first occurrence of a repeated corner's arc.
  const locate: ISteerAutoMovieCrowdGeometryPath["locate"] = AutoMovieEngineKeyframeSearch.prepareSegment(
    segments.length + 1,
    (index: number): number => segments[index]!.start,
    "previous",
  );
  return { segments, stretches, locate, length: arc };
}
