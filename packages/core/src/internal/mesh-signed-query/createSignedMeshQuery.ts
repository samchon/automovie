import {
  AutoMovieGeometryMath,
  AutoMovieGeometryMeshQueryHierarchyOperations,
  AutoMovieGeometryMeshTopologyOperations,
} from "@automovie/geometry";
import type {
  IAutoMovieMesh,
  IAutoMovieMeshQueryHierarchy,
  IAutoMovieSignedMeshQueryHit,
  IAutoMovieSignedMeshQueryOptions,
} from "@automovie/interface";

import { AutoMovieGeometryMeshQueryHierarchyOperations as SharedMeshQueryHierarchy } from "@automovie/geometry";
const boundMeshQueryPoint = SharedMeshQueryHierarchy.boundMeshQueryPoint;

import type { IBest } from "./IBest";
import type { IEdge } from "./IEdge";
import type { ISignedMeshNormal } from "./ISignedMeshNormal";
import type { ITriangle } from "./ITriangle";
import type { ITriangleSegment } from "./ITriangleSegment";
import { consider } from "./consider";
import { createSignedMeshQueryVisit } from "./createSignedMeshQueryVisit";
import { cross } from "./cross";
import { dot } from "./dot";
import { subtract } from "./subtract";
import { unit } from "./unit";

const overflowsBinary64 = AutoMovieGeometryMath.overflowsBinary64;
const buildMeshQueryHierarchy = AutoMovieGeometryMeshQueryHierarchyOperations.buildMeshQueryHierarchy;
const createMeshEdgeKey = AutoMovieGeometryMath.createMeshEdgeKey;
const triangleIndicesOf = AutoMovieGeometryMeshTopologyOperations.triangleIndicesOf;

export function createSignedMeshQuery(
  mesh: IAutoMovieMesh,
  options?: IAutoMovieSignedMeshQueryOptions,
): (point: readonly number[]) => IAutoMovieSignedMeshQueryHit {
  const boundary: IAutoMovieSignedMeshQueryOptions["boundary"] =
    options?.boundary;
  const indices: number[] = triangleIndicesOf(mesh, "Signed mesh queries");
  if (indices.length === 0)
    throw new Error("Signed mesh queries need a nonempty surface.");
  const positions: number[] = mesh.positions.slice();
  const identities: Map<string, number> = new Map();
  const vertices: number[] = [];
  for (let at: number = 0; at < positions.length; at += 3) {
    const key: string = `${positions[at]},${positions[at + 1]},${positions[at + 2]}`;
    let identity: number | undefined = identities.get(key);
    if (identity === undefined) {
      identity = identities.size;
      identities.set(key, identity);
    }
    vertices.push(identity);
  }
  const vertexNormals: ISignedMeshNormal[] = Array.from(
    { length: identities.size },
    (): ISignedMeshNormal => ({ raw: [0, 0, 0], unit: [] }),
  );
  const links: Map<number, Set<number>>[] = Array.from(
    { length: identities.size },
    (): Map<number, Set<number>> => new Map(),
  );
  const edges: Map<number | string, IEdge> = new Map();
  const edgeKey: (from: number, to: number) => number | string =
    createMeshEdgeKey(identities.size);
  const triangles: ITriangle[] = [];
  for (let at: number = 0; at < indices.length; at += 3) {
    // A loop keeps `vertices` and `positions` out of the query's closure.
    const source: number[] = indices.slice(at, at + 3);
    const ids: number[] = [];
    const points: number[][] = [];
    for (const id of source) {
      ids.push(vertices[id]!);
      points.push(positions.slice(3 * id, 3 * id + 3));
    }
    const a: number[] = points[0]!;
    const b: number[] = points[1]!;
    const c: number[] = points[2]!;
    const ab: number[] = subtract(b, a);
    const ac: number[] = subtract(c, a);
    const normal: number[] = unit(cross(ab, ac));
    const aa: number = dot(ab, ab);
    const bb: number = dot(ac, ac);
    const abac: number = dot(ab, ac);
    const spans: number = aa * bb;
    const shared: number = abac * abac;
    const determinant: number = spans - shared;
    // Detects overflow of this code's own Gram products, whose difference
    // would otherwise be unreadable.
    if (
      overflowsBinary64(spans) ||
      overflowsBinary64(shared) ||
      determinant <= 0 ||
      overflowsBinary64(determinant)
    )
      throw new Error(
        `Signed mesh triangle arithmetic must have positive rank without overflow: triangle ${at / 3}, vertices ${source.join(",")}, determinant ${determinant}, points ${JSON.stringify(points)}.`,
      );
    const segments: ITriangleSegment[] = [];
    for (let corner: number = 0; corner < 3; corner++) {
      const next: number = (corner + 1) % 3;
      const previous: number = (corner + 2) % 3;
      const from: number = ids[corner]!;
      const to: number = ids[next]!;
      const direction: number[] = subtract(points[next]!, points[corner]!);
      const u: number[] = unit(direction);
      const v: number[] = unit(subtract(points[previous]!, points[corner]!));
      const angle: number = Math.atan2(Math.hypot(...cross(u, v)), dot(u, v));
      for (let axis: number = 0; axis < 3; axis++)
        vertexNormals[from]!.raw[axis] += normal[axis]! * angle;
      // The vertex link maps each neighbour to those across an incident face.
      const before: number = ids[previous]!;
      const link: Map<number, Set<number>> = links[from]!;
      link.set(to, (link.get(to) ?? new Set<number>()).add(before));
      link.set(before, (link.get(before) ?? new Set<number>()).add(to));
      const key: number | string = edgeKey(
        Math.min(from, to),
        Math.max(from, to),
      );
      let edge: IEdge | undefined = edges.get(key);
      if (edge === undefined) {
        edge = {
          low: Math.min(from, to),
          high: Math.max(from, to),
          normal: { raw: [0, 0, 0], unit: [] },
          count: 0,
          balance: 0,
        };
        edges.set(key, edge);
      }
      for (let axis: number = 0; axis < 3; axis++)
        edge.normal.raw[axis] += normal[axis]!;
      edge.count++;
      edge.balance += from < to ? 1 : -1;
      segments.push({
        from,
        to,
        point: points[corner]!,
        direction,
        length2: dot(direction, direction),
        edge,
      });
    }
    const low: number[] = a.map((value: number, axis: number): number =>
      Math.min(value, b[axis]!, c[axis]!),
    );
    const high: number[] = a.map((value: number, axis: number): number =>
      Math.max(value, b[axis]!, c[axis]!),
    );
    triangles.push({
      id: at / 3,
      a,
      ab,
      ac,
      normal: { raw: normal, unit: unit(normal) },
      aa,
      bb,
      abac,
      determinant,
      segments,
      low,
      high,
      centre: low.map(
        (value: number, axis: number): number => value / 2 + high[axis]! / 2,
      ),
    });
  }
  const open: boolean = boundary === "open";
  const rim: Set<number> = new Set();
  for (const edge of edges.values()) {
    if (
      edge.count > 2 ||
      (edge.count === 2 && edge.balance !== 0) ||
      (edge.count === 1 && !open)
    )
      throw new Error(
        open
          ? "Signed sheet queries require singly or oppositely paired edges."
          : "Signed mesh queries require paired oppositely wound edges.",
      );
    edge.normal.unit = unit(edge.normal.raw);
    if (edge.count === 1) rim.add(edge.low).add(edge.high);
  }
  links.forEach((link: Map<number, Set<number>>, vertex: number): void => {
    if (link.size === 0) return;
    const visited: Set<number> = new Set();
    const pending: number[] = [link.keys().next().value!];
    while (pending.length > 0) {
      const next: number = pending.pop()!;
      if (visited.has(next)) continue;
      visited.add(next);
      // Paired opposite edges already establish degree two in this link.
      pending.push(...link.get(next)!);
    }
    if (visited.size !== link.size)
      throw new Error(
        "A signed mesh vertex cannot join disconnected surface fans.",
      );
    const normal: ISignedMeshNormal = vertexNormals[vertex]!;
    normal.unit = unit(normal.raw);
  });
  const root: IAutoMovieMeshQueryHierarchy<ITriangle> =
    buildMeshQueryHierarchy(triangles);
  let recent: ITriangle | undefined;
  return (point: readonly number[]): IAutoMovieSignedMeshQueryHit => {
    if (point.length !== 3)
      throw new Error("Signed mesh queries require XYZ coordinates.");
    let extent2: number = 0;
    for (let axis: number = 0; axis < 3; axis++)
      extent2 +=
        Math.max(
          Math.abs(point[axis]! - root.low[axis]!),
          Math.abs(point[axis]! - root.high[axis]!),
        ) ** 2;
    // A finite query far from the mesh can overflow its squared extent.
    if (extent2 === Infinity)
      throw new Error("Signed mesh query arithmetic must remain finite.");
    const best: IBest = {
      seed: recent,
      hit: undefined,
      point: [0, 0, 0],
      normal: undefined,
      distance2: Infinity,
      triangle: Infinity,
      feature: "face",
      boundary: false,
    };
    if (recent !== undefined) consider(point, recent, vertexNormals, rim, best);
    createSignedMeshQueryVisit(
      root,
      boundMeshQueryPoint(root, point),
      point,
      vertexNormals,
      rim,
      best,
    );
    const distance: number = Math.sqrt(best.distance2);
    const normal: ISignedMeshNormal | undefined = best.normal;
    const signedDistance: number =
      normal === undefined
        ? Infinity
        : Math.sign(dot(subtract(point, best.point), normal.raw)) * distance;
    // The infinity tests detect overflow of this code's own distance, not an
    // invalid input.
    if (
      best.hit === undefined ||
      normal === undefined ||
      distance === Infinity ||
      overflowsBinary64(signedDistance)
    )
      throw new Error("Signed mesh query arithmetic must remain finite.");
    recent = best.hit;
    return {
      point: best.point.slice(),
      normal: normal.unit.slice(),
      distance,
      signedDistance,
      triangle: best.triangle,
      feature: best.feature,
      boundary: best.boundary,
    };
  };
}
