import type { IAutoMovieSelectTriangleRegion } from "@automovie/interface";

import { AutoMovieEngineSolidMeshConstraints } from "../../geometry/AutoMovieEngineSolidMeshConstraints";
import type { IEdgeUse } from "./IEdgeUse";

export function selectTriangleRegion(
  props: IAutoMovieSelectTriangleRegion.IProps,
): number[] {
  const { indices, boundary }: typeof props = props;
  function invalidIndex(index: number): boolean {
    return index < 0;
  }
  if (
    indices.length % 3 !== 0 ||
    boundary.length < 3 ||
    new Set(boundary).size !== boundary.length ||
    indices.findIndex(invalidIndex) !== -1 ||
    boundary.findIndex(invalidIndex) !== -1
  )
    throw new Error(
      "A triangle region needs complete triangles and distinct boundary vertices with nonnegative indices.",
    );
  const barriers: Set<string> = new Set(
    boundary.map((a: number, i: number): string =>
      AutoMovieEngineSolidMeshConstraints.pairKey(
        a,
        boundary[(i + 1) % boundary.length]!,
      ),
    ),
  );
  const edges: Map<string, IEdgeUse[]> = new Map();
  const triangleEdges: string[][] = [];
  for (let i: number = 0; i < indices.length; i += 3) {
    const face: readonly [number, number, number] = [
      indices[i]!,
      indices[i + 1]!,
      indices[i + 2]!,
    ];
    if (face[0] === face[1] || face[1] === face[2] || face[2] === face[0])
      throw new Error(
        "A region source triangle must have three distinct vertices.",
      );
    const identities: string[] = [];
    for (let j: number = 0; j < 3; j++) {
      const a: number = face[j]!;
      const b: number = face[(j + 1) % 3]!;
      const identity: string = AutoMovieEngineSolidMeshConstraints.pairKey(
        a,
        b,
      );
      identities.push(identity);
      const incident: IEdgeUse[] = edges.get(identity) ?? [];
      if (
        incident.length === 2 ||
        incident.some((edge: IEdgeUse): boolean => edge.a === a)
      )
        throw new Error(
          "A region source must have consistently wound manifold edges.",
        );
      incident.push({ triangle: i / 3, a, b });
      edges.set(identity, incident);
    }
    triangleEdges.push(identities);
  }
  const pending: number[] = [];
  for (let i: number = 0; i < boundary.length; i++) {
    const a: number = boundary[i]!;
    const b: number = boundary[(i + 1) % boundary.length]!;
    const inward: IEdgeUse | undefined = edges
      .get(AutoMovieEngineSolidMeshConstraints.pairKey(a, b))
      ?.find((edge: IEdgeUse): boolean => edge.a === a && edge.b === b);
    if (inward === undefined)
      throw new Error(
        "Every oriented region boundary edge must belong to its selected surface.",
      );
    pending.push(inward.triangle);
  }
  const selected: Set<number> = new Set();
  for (let i: number = 0; i < pending.length; i++) {
    const triangle: number = pending[i]!;
    if (selected.has(triangle)) continue;
    selected.add(triangle);
    for (const identity of triangleEdges[triangle]!) {
      if (barriers.has(identity)) continue;
      const incident: IEdgeUse[] = edges.get(identity)!;
      if (incident.length === 1)
        throw new Error(
          "A region boundary must not select an outside free edge.",
        );
      for (const neighbour of incident)
        if (!selected.has(neighbour.triangle)) pending.push(neighbour.triangle);
    }
  }
  for (const identity of barriers)
    if (
      edges
        .get(identity)!
        .filter((edge: IEdgeUse): boolean => selected.has(edge.triangle))
        .length !== 1
    )
      throw new Error(
        "A region boundary must separate one connected surface patch.",
      );
  return [...selected].sort((a: number, b: number): number => a - b);
}
