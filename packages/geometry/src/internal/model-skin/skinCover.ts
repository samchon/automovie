import type {
  IAutoMovieModelShapeSkin,
  IAutoMovieVector3,
} from "@automovie/interface";

import { buildPhysicalHullFaces } from "../convex-hull/physical-hull/buildPhysicalHullFaces";
import { meshWeldDistance } from "../mesh-topology/meshWeldDistance";
import { weldPoints } from "../mesh-topology/weldPoints";
import type { IModelPlacement } from "../model-runtime/IModelPlacement";
import { preparePoint } from "../rigid-transforms/rigidTransform/preparePoint";
import { compose } from "../rigid-transforms/transform/compose";
import { boxCorners, scale } from "../vectors/vector3";
import type { ISkinSurface } from "./ISkinSurface";
import { coverWeights } from "./coverWeights";
import { skinBar } from "./skinBar";

export function skinCover(
  target: ISkinSurface,
  cover: IAutoMovieModelShapeSkin.ICover,
  part: (id: string) => IModelPlacement,
): void {
  const { parts, bones } = cover;
  if (!parts.length || !bones.length)
    throw new RangeError("A cover needs solids and distinct bones");
  const boneNames: string[] = [];
  const seenBones: Set<string> = new Set();
  const bars: ReturnType<typeof skinBar>[] = [];
  for (let i: number = 0; i < bones.length; ++i) {
    const id: string = bones[i]!;
    if (seenBones.has(id))
      throw new RangeError("A cover needs solids and distinct bones");
    seenBones.add(id);
    boneNames.push(id);
    bars.push(skinBar(part(id)));
  }
  const placed: IAutoMovieVector3[] = [];
  for (const id of parts) {
    const { forms, frame } = part(id);
    for (const form of forms) {
      const { translation, rotation } = compose(frame, form.frame);
      const place = preparePoint({ position: translation, rotation });
      const solid = form.solid;
      if (form.cell) {
        for (const p of form.cell.points) placed.push(place(p));
      } else if (solid?.kind === "box") {
        for (
          const p of
          boxCorners(scale(solid.halfExtents, -1), solid.halfExtents)
        )
          placed.push(place(p));
      } else throw new RangeError(`Cover part ${id} needs a solid with flat faces`);
    }
  }
  // Independent transforms can round a shared seam in different directions.
  // Weld as the mesh is welded before triangulation, so a seam contributes
  // one heat row and no sliver triangles. Keep the original coordinates.
  const positions: Float64Array = new Float64Array(placed.length * 3);
  for (let i: number = 0; i < placed.length; ++i) {
    const p: IAutoMovieVector3 = placed[i]!;
    positions[3 * i] = p.x;
    positions[3 * i + 1] = p.y;
    positions[3 * i + 2] = p.z;
  }
  const points: Int32Array = weldPoints(positions, meshWeldDistance(positions));
  const corners: IAutoMovieVector3[] = [];
  for (let i: number = 0; i < placed.length; ++i)
    if (points[i] === corners.length) corners.push(placed[i]!);
  const hull = buildPhysicalHullFaces(corners, false);
  if (hull.depth <= 0)
    throw new RangeError("Cover corners must enclose a volume");
  // Keep the hull's shared corners through the heat solve. A per-face
  // display split would disconnect diffusion across every polytope edge.
  const ordinals: Map<IAutoMovieVector3, number> = new Map();
  for (const [i, point] of hull.vertices.entries()) ordinals.set(point, i);
  const triangles: number[] = [];
  for (const { loop } of hull.faces) {
    const first: number = ordinals.get(loop[0]!)!;
    for (let i: number = 2; i < loop.length; ++i)
      triangles.push(first, ordinals.get(loop[i - 1]!)!, ordinals.get(loop[i]!)!);
  }
  target.reserve(hull.vertices.length, triangles.length);
  const weights = coverWeights(hull, triangles, bars);
  const addVertex = target.bindPalette(boneNames);
  const vertices: number[] = new Array<number>(hull.vertices.length);
  for (let i: number = 0; i < hull.vertices.length; ++i) {
    const rowWeights: number[] = new Array<number>(boneNames.length);
    for (let j: number = 0; j < boneNames.length; ++j)
      rowWeights[j] = weights[j]![i]!;
    vertices[i] = addVertex(hull.vertices[i]!, rowWeights);
  }
  for (const index of triangles) target.indices.push(vertices[index]!);
}
