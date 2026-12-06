import type { IAutoMovieDrawingEdge, IAutoMovieDrawingFrame, IAutoMovieDrawingTriangle, IAutoMovieVector3 } from "@automovie/interface";

import type { IEdgeOwners } from "./IEdgeOwners";
import { DRAWING_EPSILON } from "../drawing-projection/DRAWING_EPSILON";
import { cross as crossVector3 } from "../vectors/vector3/cross";
import { dot as dotVector3 } from "../vectors/vector3/dot";
import { length as lengthVector3 } from "../vectors/vector3/length";
import { roundDrawingScalar } from "../drawing-rounding/roundDrawingScalar";
import { subtract as subtractVector3 } from "../vectors/vector3/subtract";

export function drawingSilhouetteEdges(
  frame: IAutoMovieDrawingFrame,
  triangles: readonly IAutoMovieDrawingTriangle[],
): IAutoMovieDrawingEdge[] {
  function key(point: IAutoMovieVector3): string {
    return `${roundDrawingScalar(point.x)},${roundDrawingScalar(point.y)},${roundDrawingScalar(point.z)}`;
  }
  const owners: Map<string, IEdgeOwners> = new Map();
  for (const triangle of triangles) {
    const normal: IAutoMovieVector3 = crossVector3(
      subtractVector3(triangle.b, triangle.a),
      subtractVector3(triangle.c, triangle.a),
    );
    if (lengthVector3(normal) <= DRAWING_EPSILON)
      continue;
    const front: boolean = dotVector3(normal, frame.normal) > 0;
    const corners: IAutoMovieVector3[] = [triangle.a, triangle.b, triangle.c];
    const keys: string[] = corners.map(key);
    for (let index: number = 0; index < 3; ++index) {
      const left: string = keys[index]!;
      const right: string = keys[(index + 1) % 3]!;
      if (left === right) continue;
      const id: string = left < right
        ? `${left}|${right}`
        : `${right}|${left}`;
      let current: IEdgeOwners | undefined = owners.get(id);
      if (current === undefined) {
        current = {
          edge: { from: corners[index]!, to: corners[(index + 1) % 3]! },
          front: 0,
          back: 0,
        };
        owners.set(id, current);
      }
      if (front) ++current.front;
      else ++current.back;
    }
  }
  const edges: IAutoMovieDrawingEdge[] = [];
  for (const entry of owners.values())
    if (entry.front + entry.back === 1 || (entry.front > 0 && entry.back > 0))
      edges.push(entry.edge);
  return edges;
}
