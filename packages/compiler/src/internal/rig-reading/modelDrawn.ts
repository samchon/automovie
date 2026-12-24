import {
  AutoMovieGeometryPrimitiveMeshingOperations,
  AutoMovieGeometryRigidTransform,
} from "@automovie/geometry";
import type {
  IAutoMovieMesh,
  IAutoMovieModelPart,
  IAutoMovieRigLink,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IModelSource } from "./IModelSource";
import type { IModelTree } from "./IModelTree";
import { linkParts } from "./linkParts";
import { modelTree } from "./modelTree";
import { prepareOutside } from "./prepareOutside";
import { rigidFrame } from "./rigidFrame";

/**
 * Measure for each link how far its drawn surface stands outside its solids, metres.
 *
 * The distance from a convex solid is convex along a triangle, so none of its points is
 * farther out than its farthest corner. The nearest solid of that kind gives the bound
 * of the triangle, which is never too small. It is too great where a triangle lies in
 * several solids and in none as a whole.
 *
 * A link without a solid below its surface has no number. Neither has any link of a model
 * whose surface bends with its links, nor the root when a part rides no link.
 */
export function modelDrawn(
  source: Pick<IModelSource, "entity" | "fixedParts" | "joints" | "lines" | "restLinks">,
  links: readonly IAutoMovieRigLink[],
  drawing: readonly IAutoMovieModelPart[],
): Readonly<Record<string, number>> {
  if (drawing.some(bends)) return {};
  const tree: IModelTree = modelTree(source);
  const parts: ReadonlyMap<string, readonly string[]> = linkParts(source, tree);
  const drawn: ReadonlyMap<string, IAutoMovieModelPart> = new Map(
    drawing.map((part) => [part.id, part]),
  );
  const placed: ReadonlySet<string> = new Set([
    ...source.lines.map((line) => line.id),
    ...[...parts.values()].flat(),
  ]);
  const lost: boolean = drawing.some((part) => !placed.has(part.id));
  const far: Record<string, number> = {};
  for (const link of links) {
    const frame: IAutoMovieRigidTransform | undefined = tree.frames.get(
      link.id,
    );
    if (frame === undefined || (lost && link.id === tree.root)) continue;
    const toLink: IAutoMovieRigidTransform = AutoMovieGeometryRigidTransform.inverse(
      frame,
    );
    const solids: readonly IOutside[] = link.solids.flatMap(
      (solid): readonly IOutside[] => {
        const distance = prepareOutside(solid);
        return distance === null ? [] : [{ id: solid.id, distance }];
      },
    );
    let most: number = 0;
    for (const id of parts.get(link.id) ?? []) {
      const part: IAutoMovieModelPart | undefined = drawn.get(id);
      if (part === undefined) continue;
      const own: readonly IOutside[] = solids.filter(
        (solid) => solid.id === id,
      );
      most =
        Math.max(most, partOutside(part, toLink, own.length > 0 ? own : solids));
    }
    if (most < Infinity) far[link.id] = most;
  }
  return far;
}

/** A convex solid of a link and the distance of a point from it. */
interface IOutside {
  readonly id: string;
  readonly distance: (point: IAutoMovieVector3) => number;
}

/** Whether the surface of a part follows more than the one link that carries it. */
function bends({ attachedBone, geometry }: IAutoMovieModelPart): boolean {
  return attachedBone !== null ||
    (geometry.type === "mesh" &&
      (geometry.mesh.skin !== null ||
      geometry.mesh.partSkin !== undefined));
}

/** Bound the distance of a part's surface from the nearest of some solids. */
function partOutside(
  part: IAutoMovieModelPart,
  toLink: IAutoMovieRigidTransform,
  solids: readonly IOutside[],
): number {
  if (solids.length === 0) return Infinity;
  const mesh: IAutoMovieMesh = AutoMovieGeometryPrimitiveMeshingOperations.realizeGeometry(
    part.geometry,
  ).mesh;
  const count: number = mesh.positions.length / 3;
  const scale: IAutoMovieVector3 = part.transform?.scale ??
    { x: 1, y: 1, z: 1 };
  const place = AutoMovieGeometryRigidTransform.preparePoint(
    part.transform === null
      ? toLink
      : AutoMovieGeometryRigidTransform.prepareCompose(toLink)(
          rigidFrame(part.transform),
        ),
  );
  const outside: readonly Float64Array[] = solids.map(
    () => new Float64Array(count),
  );
  for (let vertex: number = 0; vertex < count; ++vertex) {
    const point: IAutoMovieVector3 = place({
      x: mesh.positions[3 * vertex]! * scale.x,
      y: mesh.positions[3 * vertex + 1]! * scale.y,
      z: mesh.positions[3 * vertex + 2]! * scale.z,
    });
    for (const [index, solid] of solids.entries())
      outside[index]![vertex] =
      solid.distance(point);
  }
  const corners: number = mesh.indices?.length ?? count;
  let most: number = 0;
  for (let first: number = 0; first < corners; first += 3) {
    const [a, b, c] = [first, first + 1, first + 2].map(
      (index): number => mesh.indices?.[index] ?? index,
    );
    let least: number = Infinity;
    for (const far of outside)
      least =
      Math.min(least, Math.max(far[a!]!, far[b!]!, far[c!]!));
    most = Math.max(most, least);
  }
  return most;
}
