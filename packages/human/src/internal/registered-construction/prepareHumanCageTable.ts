import { AutoMovieGeometrySubdivisionLimitOperations } from "@automovie/geometry";
import type { IAutoMovieSubdivisionStencilTable } from "@automovie/interface";

import type { IHumanCage } from "./IHumanCage";
import type { IHumanCageTable } from "./IHumanCageTable";
import type { IHumanCageVertex } from "./IHumanCageVertex";

// OpenSubdiv 86b1a462e50e far/stencilTableFactory.cpp:63-118 and
// regression/osd_regression/main.cpp:215-258. Only connectivity enters
// the position stencil. Material coordinates are face parameters and
// remain linear, including the shared rim between two anatomical charts.
export function prepareHumanCageTable(cage: IHumanCage): IHumanCageTable {
  const stencils: IAutoMovieSubdivisionStencilTable =
    AutoMovieGeometrySubdivisionLimitOperations.refineSubdivisionCage({
      cage: {
        positions: cage.vertices.flatMap((v) => v.point.map((n) => n / 1000)),
        faces: cage.faces,
      },
      levels: 1,
      semanticCageLoops: Object.fromEntries(cage.loops),
    });
  const owners: string[] = [];
  const ids: Map<string, number> = new Map();
  const coordinates: number[] = new Array<number>(3 * stencils.refinedVertexCount);
  function write(id: number, owner: string, station: number, phase: number): void {
    if (!ids.has(owner)) ids.set(owner, owners.push(owner) - 1);
    coordinates[3 * id] = ids.get(owner)!;
    coordinates[3 * id + 1] = station;
    coordinates[3 * id + 2] = phase;
  }
  for (const [i, v] of cage.vertices.entries()) write(i, v.owner, v.station, v.phase);
  function centre(id: number, corners: readonly number[]): void {
    // Use the same owner on both traversals of an edge. Inside the wet
    // line the band owns every half-step, including its first paired row.
    let reference: number = corners[0]!;
    for (const index of corners)
      if (cage.vertices[index]!.owner === "band.mouth" || (
        cage.vertices[reference]!.owner !== "band.mouth" && index < reference
      )) reference = index;
    const origin: IHumanCageVertex = cage.vertices[reference]!;
    let total: number = 0;
    let station: number = 0;
    let phase: number = 0;
    for (const index of corners) {
      const vertex: IHumanCageVertex = cage.vertices[index]!;
      if (origin.owner !== vertex.owner) continue;
      const turn: number = vertex.phase - origin.phase;
      phase += turn - 2 * Math.PI * Math.round(turn / (2 * Math.PI));
      station += vertex.station;
      ++total;
    }
    write(id, origin.owner, station / total, origin.phase + phase / total);
  }
  // Geometry's single refinement emits one child per original corner
  // in [vertex, next edge, face, previous edge] order.
  for (const [i, face] of cage.faces.entries()) {
    const base: number = 16 * i;
    centre(stencils.quads[base + 2]!, face);
    for (let j = 0; j < 4; ++j) {
      const a: number = face[j]!;
      const b: number = face[(j + 1) % 4]!;
      if (a < b) centre(stencils.quads[base + 4 * j + 1]!, [a, b]);
    }
  }
  return { stencils, coordinates, owners };
}
