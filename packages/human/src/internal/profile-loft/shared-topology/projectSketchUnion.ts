import { AutoMovieGeometryLoftAssembly, AutoMovieGeometryMath } from "@automovie/geometry";
import type { AutoMovieVector3Tuple, IAutoMovieConstructionDiagnostic } from "@automovie/interface";

import { HUMAN_SKIN_ACCURACY } from "../../skin-rig/HUMAN_SKIN_ACCURACY";
import type { HumanQuadManifoldBuilder } from "./HumanQuadManifoldBuilder";
import type { IPackedSketchSolid } from "./IPackedSketchSolid";
import { crossHumanLoft } from "./crossHumanLoft";
import { projectHumanFibre } from "./projectHumanFibre";

/**
 * Project an isolated joining collar in the same ordered drawing as the
 * full skin. A local index may cover a slab. Its open ends and triangle
 * diagonals cannot decide a crossing of the original complete loft.
 */
export function projectSketchUnion(
  builder: HumanQuadManifoldBuilder,
  vertices: readonly number[],
  normals: { readonly nx: Float64Array; readonly ny: Float64Array; readonly nz: Float64Array },
  solidA: IPackedSketchSolid,
  solidB: IPackedSketchSolid,
  kAB: number,
  maxDispMm: number,
  symmetric: boolean,
  solidC?: IPackedSketchSolid,
  kC: number = 0,
  blendBCFirst: boolean = false,
  reflectTrunk: boolean = false,
): IAutoMovieConstructionDiagnostic[] {
  if (!vertices.length) return [];
  type Node = AutoMovieGeometryLoftAssembly.INode;
  const reflection = AutoMovieGeometryLoftAssembly.reflection({ point: [0, 0, 0], normal: [1, 0, 0] });
  const part = (solid: IPackedSketchSolid, reflect: boolean): Node => ({
    type: "part", name: String(solid.owner), sketch: solid.sketch,
    places: solid.mirrorX !== reflect ? [reflection] : [],
  });
  const union = (a: Node, b: Node, radius: number): Node => ({
    type: "union", children: [a, b], radius,
  });
  const a: Node = part(solidA, reflectTrunk);
  const b: Node = part(solidB, false);
  const tree: Node = !solidC ? union(a, b, kAB)
    : blendBCFirst ? union(a, union(b, part(solidC, false), kC), kAB)
      : union(union(a, b, kAB), part(solidC, false), kC);
  const field = AutoMovieGeometryLoftAssembly.prepareProjection(tree, undefined, "columns");
  const tolerance: number = 1000 * HUMAN_SKIN_ACCURACY / 10;
  const notes: IAutoMovieConstructionDiagnostic[] = [];
  const paired: Set<number> = new Set();
  for (const v of vertices) {
    if (paired.has(v)) continue;
    const partner: number = builder.getMirror(v);
    const origin: AutoMovieVector3Tuple = builder.getPosition(v);
    const x: number = partner === v ? 0 : normals.nx[v]!;
    const y: number = normals.ny[v]!, z: number = normals.nz[v]!;
    const length: number = AutoMovieGeometryMath.hypot(x, y, z);
    if (length === 0) {
      notes.push({ node: "skin", contract: "an outward collar direction", detail: `No normal at vertex ${v}.` });
      continue;
    }
    const axis: AutoMovieVector3Tuple = [x / length, y / length, z / length];
    const query = projectHumanFibre(field, origin, axis, maxDispMm, tolerance, String(builder.getOwner(v)));
    const hit = crossHumanLoft(query.field, origin, axis, maxDispMm, tolerance, query.section);
    if (!hit.resolved) notes.push({
      node: "skin", contract: "an exposed collar on the joined loft",
      detail: `Vertex ${v} at (${hit.point.join(", ")}) mm has a residual of ${hit.reading.distance} mm ` +
        `on ${hit.reading.part}, limit ${tolerance} mm, reach ${maxDispMm} mm.`,
    });
    builder.setPosition(v, hit.point);
    if (symmetric && partner >= 0 && partner !== v) {
      builder.setPositionXYZ(partner, -hit.point[0], hit.point[1], hit.point[2]);
      paired.add(partner);
    }
  }
  return notes;
}

