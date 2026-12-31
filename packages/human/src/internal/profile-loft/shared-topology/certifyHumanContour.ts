import { type AutoMovieGeometryLoftAssembly, AutoMovieGeometryMeshCrossingQuery } from "@automovie/geometry";
import type { IAutoMovieConstructionDiagnostic } from "@automovie/interface";

import type { IHumanSurface } from "../IHumanSurface";
import type { captureHumanLanding } from "./captureHumanLanding";
import { inspectHumanStitching } from "./inspectHumanStitching";
import type { prepareHumanContourClearance } from "./prepareHumanContourClearance";

/**
 * Inspect the actual wound pre-seal triangles in metres. Use the field
 * normal from each crossing, never the area normal of the face being
 * judged. Keep distinct physical indices at the touching lip margins.
 */
export function certifyHumanContour(
  mesh: Omit<IHumanSurface, "normals">,
  slopes: {
    nx: Float64Array;
    ny: Float64Array;
    nz: Float64Array;
    landing?: ReturnType<typeof captureHumanLanding>;
    clearance?: ReturnType<typeof prepareHumanContourClearance>;
    rails?: ReadonlyMap<number, string>;
  },
  field: ReturnType<typeof AutoMovieGeometryLoftAssembly.prepareField>,
  accuracyMetres: number,
  notes: IAutoMovieConstructionDiagnostic[],
  onClearance?: (inspect: ReturnType<typeof AutoMovieGeometryMeshCrossingQuery.prepareSelf>) => void,
): void {
  const { positions, indices, boundaries } = mesh;
  inspectHumanStitching(positions.length / 3, indices, notes, slopes.rails);
  const { nx, ny, nz } = slopes;
  const web = new Map<number, [number, number, number]>();
  const rails = new Map<number, string>();
  for (const [name, ids] of Object.entries(boundaries ?? {})) {
    for (const id of ids) rails.set(id, name);
    if (!name.endsWith(".web") && !name.endsWith(".web.right")) continue;
    for (let i = 1; i + 1 < ids.length; ++i) web.set(ids[i]!, [0, 0, 0]);
  }
  const accumulate = (id: number, x: number, y: number, z: number): void => {
    const normal = web.get(id);
    if (!normal) return;
    normal[0] += x;
    normal[1] += y;
    normal[2] += z;
  };
  const describe = (id: number): string =>
    `${mesh.parts[mesh.owners[id]!]}[${id}]${rails.has(id) ? " on " + rails.get(id) : ""}`;
  const face = (t: number): string =>
    `${t} (${describe(indices[3 * t]!)}, ${describe(indices[3 * t + 1]!)}, ${describe(indices[3 * t + 2]!)})`;
  const turned: number[] = [];
  for (let i = 0; i < indices.length; i += 3) {
    const a = indices[i]!, b = indices[i + 1]!, c = indices[i + 2]!;
    const u = 3 * a, v = 3 * b, w = 3 * c;
    const dx = positions[v]! - positions[u]!;
    const dy = positions[v + 1]! - positions[u + 1]!;
    const dz = positions[v + 2]! - positions[u + 2]!;
    const ex = positions[w]! - positions[u]!;
    const ey = positions[w + 1]! - positions[u + 1]!;
    const ez = positions[w + 2]! - positions[u + 2]!;
    const x = dy * ez - dz * ey;
    const y = dz * ex - dx * ez;
    const z = dx * ey - dy * ex;
    // Working axes transform to (z, y, -x) on export.
    const area = x * (nz[a]! + nz[b]! + nz[c]!) + y * (ny[a]! + ny[b]! + ny[c]!)
      - z * (nx[a]! + nx[b]! + nx[c]!);
    if (!(area > 0)) turned.push(i / 3);
    accumulate(a, x, y, z);
    accumulate(b, x, y, z);
    accumulate(c, x, y, z);
  }
  if (turned.length) notes.push({
    node: "skin", contract: "the final triangles face out of the composed skin",
    detail: `${turned.length} reversed or degenerate triangles: ${turned.map(face).join(", ")}.` +
      (slopes.landing ? " " + slopes.landing(turned[0]!, indices) : ""),
  });
  for (const [v, [x, y, z]] of web) {
    const norm = Math.sqrt(x * x + y * y + z * z);
    const probe = (offset: number): number => field([
      -1000 * (positions[3 * v + 2]! + offset * z),
      1000 * (positions[3 * v + 1]! + offset * y),
      1000 * (positions[3 * v]! + offset * x),
    ]).distance;
    if (!(norm > 0 && probe(-accuracyMetres / norm) < 0 && probe(accuracyMetres / norm) > 0))
      notes.push({
        node: "skin", contract: "the exposed side of each web clears the adjacent shafts",
        detail: `The final normal at ${describe(v)} does not cross from tissue to air within ${accuracyMetres} m.`,
      });
  }
  const count = positions.length / 3;
  // The final volume may reverse the guide. Only identical connectivity
  // and coordinates can reuse its contact result and search hierarchy.
  const source = slopes.clearance;
  const identical: boolean = source !== undefined &&
    source.indices.length === indices.length && source.positions.length === positions.length &&
    indices.every((id, i) => id === source.indices[i]) && positions.every((x, i) => x === source.positions[i]);
  const inspect = identical ? source!.inspect : AutoMovieGeometryMeshCrossingQuery.prepareSelf({
    positions: Array.from(positions), indices: Array.from(indices), normals: null, uvs: null, skin: null,
    physicalVertices: {
      sources: [{ domain: "construction", id: 0, count }],
      vertices: Array.from({ length: count }, (_, i) => i),
    },
  });
  const crossings = identical ? source!.crossings : inspect(positions).crossings;
  if (crossings.length) notes.push({
    node: "skin", contract: "nonadjacent skin triangles stay clear before lip sealing",
    detail: `${crossings.length} strict crossings or coplanar overlaps: ${crossings.map(
      ({ triangle, other }) => face(triangle) + " with " + face(other),
    ).join(", ")}.`,
  });
  onClearance?.(inspect);
}
