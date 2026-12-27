import type {
  IAutoMovieHeightRule,
  IAutoMovieTessellation,
  IAutoMovieVector3,
} from "@automovie/interface";

import * as AutoMovieGeometryBinary64Operations from "../../operations/AutoMovieGeometryBinary64Operations";
import type * as AutoMovieGeometryGradedGroundOperations from "../../operations/AutoMovieGeometryGradedGroundOperations";
import * as AutoMovieGeometrySurfaceGroundOperations from "../../operations/AutoMovieGeometrySurfaceGroundOperations";
import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import type { IGroundDivision } from "./IGroundDivision";
import type { IGroundFace } from "./IGroundFace";
import type { IGroundTriangles } from "./IGroundTriangles";
import type { IGroundWeld } from "./IGroundWeld";
import { createGroundWeld } from "./createGroundWeld";
import { groundClipDistance } from "./groundClipDistance";
import { prepareGroundAxes } from "./prepareGroundAxes";
import { subtractBed } from "./subtractBed";

const powBinary64 = AutoMovieGeometryBinary64Operations.powBinary64;
const upwardNormal = AutoMovieGeometrySurfaceGroundOperations.upwardNormal;
/**
 * Draw a divided ground, one mesh for each face and one for what is left.
 *
 * Triangles are cut along the borders of the beds and the faces, where the ground
 * or its look changes. A cut that ends on another part's edge becomes a corner of
 * that part too, also across the triangle's own edge, so the meshes meet without
 * a gap. Normals are the rule's own, read on the part's side of a border.
 *
 * @param faces Areas in order; where two overlap, the earlier one is drawn.
 * @returns The meshes of the faces in their order, then that of the rest; `null`
 *   where nothing is left or wanted.
 */
export function tessellateGround(
  ground: IGradedGround,
  triangles: IGroundTriangles,
  faces: readonly IGroundFace[],
): readonly (IAutoMovieTessellation | null)[] {
  const { along, width, depth }: IAutoMovieHeightRule.IExtent = ground.extent;
  const { world } = prepareGroundAxes(ground.extent, along);
  const parcel: IBorder = createBorder(0, [
    world(0, 0),
    world(width, 0),
    world(width, depth),
    world(0, depth),
  ]);
  const beds: readonly IBorder[] = ground.beds.map(
    ({ polygon }: IGroundBed, i: number): IBorder => createBorder(i, polygon),
  );
  const borders: readonly IBorder[] = faces.flatMap(
    ({ pieces }: IGroundFace, i: number): IBorder[] =>
      pieces.map((piece: readonly Corner[]): IBorder => createBorder(i, piece)),
  );

  const clip: number = groundClipDistance(ground.extent);
  const weld: IGroundWeld = createGroundWeld(clip);
  const lattice: Map<number, number> = new Map();
  const stride: number = powBinary64(2, 26);
  function latticeIndex(i: number, j: number): number {
    const key: number = i * stride + j;
    const known: number | undefined = lattice.get(key);
    if (known !== undefined) return known;
    const index: number = weld.index(
      world(i * triangles.cell, j * triangles.cell),
    );
    lattice.set(key, index);
    return index;
  }

  const leaves: ILeaf[] = [];
  const onEdges: Map<number, Set<number>> = new Map();
  for (let k: number = 0; k < triangles.corners.length; k += 6) {
    const corners: readonly number[] = [0, 2, 4].map((c: number): number =>
      latticeIndex(triangles.corners[k + c]!, triangles.corners[k + c + 1]!),
    );
    const parts: readonly IPart[] = divideLeaf(
      corners.map((index: number): Corner => weld.points[index]!),
      corners,
    );
    const leaf: ILeaf = { corners, parts };
    leaves.push(leaf);
    const points: readonly number[] = innerPoints(leaf);
    if (points.length === 0) continue;
    for (const [from, to] of edgesOf(corners))
      for (const point of points)
        if (between(weld.points, point, from, to, clip) !== null) {
          const key: number = keyEdge(from, to);
          const known: Set<number> | undefined = onEdges.get(key);
          if (known === undefined) onEdges.set(key, new Set([point]));
          else known.add(point);
        }
  }

  const meshes: readonly IMesh[] = [...faces, null].map(
    (): IMesh => ({
      positions: [],
      normals: [],
      indices: [],
      vertices: new Map(),
    }),
  );
  for (const leaf of leaves) {
    const points: Set<number> = new Set(innerPoints(leaf));
    for (const [from, to] of edgesOf(leaf.corners))
      for (const point of onEdges.get(keyEdge(from, to)) ?? [])
        points.add(point);
    for (const part of leaf.parts)
      if (part.face === faces.length || faces[part.face]!.drawn)
        drawPart(meshes[part.face]!, part, points);
  }
  return meshes.map(
    ({ positions, normals, indices }: IMesh): IAutoMovieTessellation | null =>
      indices.length === 0 ? null : { positions, normals, indices },
  );

  /** Cuts a triangle along every border that crosses it. */
  function divideLeaf(
    triangle: readonly Corner[],
    corners: readonly number[],
  ): readonly IPart[] {
    const box: IBox = boxOf(triangle);
    const rest: number = faces.length;
    let parts: readonly IDraft[] = [{ ring: triangle, face: rest, bed: null }];
    let cut: boolean = false;
    if (along || !contains(parcel.box, box)) {
      cut = true;
      const { inside }: IGroundDivision = subtractBed(
        triangle,
        parcel.ring,
        clip,
      );
      parts = inside === null ? [] : [{ ring: inside, face: rest, bed: null }];
    }
    for (const bed of beds)
      if (meet(bed.box, box)) {
        cut = true;
        parts = parts.flatMap((part: IDraft): readonly IDraft[] =>
          part.bed !== null ? [part] : divideDraft(part, bed, { bed: bed.of }, clip),
        );
      }
    for (const border of borders)
      if (meet(border.box, box)) {
        cut = true;
        parts = parts.flatMap((part: IDraft): readonly IDraft[] =>
          part.face !== rest
            ? [part]
            : divideDraft(part, border, { face: border.of }, clip),
        );
      }
    if (!cut) return [{ ring: corners, face: rest, bed: null }];
    return parts.map(({ ring, face, bed }: IDraft): IPart => {
      const indices: readonly number[] = ring.map(weld.index);
      return {
        ring: indices.filter(
          (index: number, i: number): boolean =>
            index !== indices[(i + 1) % indices.length],
        ),
        face,
        bed: bed === null ? null : ground.beds[bed]!,
      };
    });
  }

  /** Every corner of a triangle's parts that is not its own. */
  function innerPoints(leaf: ILeaf): readonly number[] {
    return leaf.parts.flatMap(({ ring }: IPart): number[] =>
      ring.filter((index: number): boolean => !leaf.corners.includes(index)),
    );
  }

  /** Adds one part, with the corners that its neighbours have on its edges. */
  function drawPart(
    mesh: IMesh,
    part: IPart,
    points: ReadonlySet<number>,
  ): void {
    const ring: readonly number[] =
      points.size === 0
        ? part.ring
        : part.ring.flatMap((from: number, i: number): number[] => {
            const to: number = part.ring[(i + 1) % part.ring.length]!;
            const found: (readonly [at: number, point: number])[] = [];
            for (const point of points) {
              const at: number | null = between(
                weld.points,
                point,
                from,
                to,
                clip,
              );
              if (at !== null) found.push([at, point]);
            }
            return [
              from,
              ...found
                .sort(
                  (
                    a: readonly [number, number],
                    b: readonly [number, number],
                  ): number => a[0] - b[0],
                )
                .map(([, point]: readonly [number, number]): number => point),
            ];
          });
    if (ring.length < 3) return;
    const corners: readonly Corner[] = ring.map(
      (index: number): Corner => weld.points[index]!,
    );
    const start: number = corners.findIndex((_: Corner, at: number): boolean =>
      fansOut(corners, at, clip),
    );
    const vertices: readonly number[] = ring.map((index: number): number =>
      vertexOf(mesh, part.bed, index),
    );
    if (start >= 0) {
      for (let i: number = 1; i + 1 < ring.length; ++i)
        mesh.indices.push(
          vertices[start]!,
          vertices[(start + i) % ring.length]!,
          vertices[(start + i + 1) % ring.length]!,
        );
      return;
    }
    // Corners in a row on every side leave no corner that sees the others.
    const middle: number = addVertex(
      mesh,
      part.bed,
      corners.reduce((sum: number, { x: px }: Corner): number => sum + px, 0) /
        corners.length,
      corners.reduce((sum: number, { z: pz }: Corner): number => sum + pz, 0) /
        corners.length,
    );
    vertices.forEach((vertex: number, i: number): void => {
      mesh.indices.push(middle, vertex, vertices[(i + 1) % vertices.length]!);
    });
  }

  function vertexOf(
    mesh: IMesh,
    bed: IGroundBed | null,
    index: number,
  ): number {
    const key: number =
      (bed === null ? 0 : ground.beds.indexOf(bed) + 1) * stride + index;
    const known: number | undefined = mesh.vertices.get(key);
    if (known !== undefined) return known;
    const { x: px, z: pz }: Corner = weld.points[index]!;
    const vertex: number = addVertex(mesh, bed, px, pz);
    mesh.vertices.set(key, vertex);
    return vertex;
  }

  function addVertex(
    mesh: IMesh,
    bed: IGroundBed | null,
    px: number,
    pz: number,
  ): number {
    const slope: IGroundSlope = ground.at(px, pz, bed);
    const normal: IAutoMovieVector3 = upwardNormal(-slope.x, 1, -slope.z)!;
    mesh.positions.push(px, slope.value, pz);
    mesh.normals.push(normal.x, normal.y, normal.z);
    return mesh.positions.length / 3 - 1;
  }
}
type IGradedGround = AutoMovieGeometryGradedGroundOperations.IGradedGround;
type IGroundBed = AutoMovieGeometryGradedGroundOperations.IGroundBed;

type IGroundSlope = AutoMovieGeometryGradedGroundOperations.IGroundSlope;

type Corner = IAutoMovieHeightRule.IBedCorner;

/** A convex area with the index of what it belongs to. */
interface IBorder {
  readonly of: number;
  readonly ring: readonly Corner[];
  readonly box: IBox;
}

/** A box over the plan. */
interface IBox {
  readonly minX: number;
  readonly minZ: number;
  readonly maxX: number;
  readonly maxZ: number;
}

/** A part of a triangle while it is cut. */
interface IDraft {
  readonly ring: readonly Corner[];
  readonly face: number;
  readonly bed: number | null;
}

/** A part of a triangle with its corners welded. */
interface IPart {
  readonly ring: readonly number[];
  readonly face: number;
  readonly bed: IGroundBed | null;
}

/** A triangle of the division and what it was cut into. */
interface ILeaf {
  readonly corners: readonly number[];
  readonly parts: readonly IPart[];
}

/** A mesh as it grows, with its vertices by bed and point. */
interface IMesh {
  readonly positions: number[];
  readonly normals: number[];
  readonly indices: number[];
  readonly vertices: Map<number, number>;
}

function createBorder(of: number, ring: readonly Corner[]): IBorder {
  return { of, ring, box: boxOf(ring) };
}

function boxOf(ring: readonly Corner[]): IBox {
  const xs: readonly number[] = ring.map(({ x }: Corner): number => x);
  const zs: readonly number[] = ring.map(({ z }: Corner): number => z);
  return {
    minX: Math.min(...xs),
    minZ: Math.min(...zs),
    maxX: Math.max(...xs),
    maxZ: Math.max(...zs),
  };
}

function meet(a: IBox, b: IBox): boolean {
  return (
    a.minX < b.maxX && b.minX < a.maxX && a.minZ < b.maxZ && b.minZ < a.maxZ
  );
}

function contains(outer: IBox, inner: IBox): boolean {
  return (
    outer.minX <= inner.minX &&
    outer.minZ <= inner.minZ &&
    outer.maxX >= inner.maxX &&
    outer.maxZ >= inner.maxZ
  );
}

function divideDraft(
  part: IDraft,
  border: IBorder,
  inner: Partial<IDraft>,
  clip: number,
): readonly IDraft[] {
  const { inside, outside }: IGroundDivision = subtractBed(
    part.ring,
    border.ring,
    clip,
  );
  return [
    ...(inside === null ? [] : [{ ...part, ...inner, ring: inside }]),
    ...outside.map(
      (ring: readonly Corner[]): IDraft => ({ ...part, ring }),
    ),
  ];
}

function edgesOf(
  corners: readonly number[],
): readonly (readonly [from: number, to: number])[] {
  return corners.map((from: number, i: number): readonly [number, number] => [
    from,
    corners[(i + 1) % corners.length]!,
  ]);
}

function keyEdge(from: number, to: number): number {
  return Math.min(from, to) * powBinary64(2, 26) + Math.max(from, to);
}

/** How far along an edge a point lies on it, strictly between its ends. */
function between(
  points: readonly Corner[],
  point: number,
  from: number,
  to: number,
  clip: number,
): number | null {
  if (point === from || point === to) return null;
  const a: Corner = points[from]!;
  const b: Corner = points[to]!;
  const p: Corner = points[point]!;
  const length: number = hypotBinary64(b.x - a.x, b.z - a.z);
  const tx: number = (b.x - a.x) / length;
  const tz: number = (b.z - a.z) / length;
  const along: number = (p.x - a.x) * tx + (p.z - a.z) * tz;
  const aside: number = (p.x - a.x) * tz - (p.z - a.z) * tx;
  return Math.abs(aside) <= clip && along > 0 && along < length ? along : null;
}

/** Whether a convex ring divides into triangles from one corner. */
function fansOut(
  ring: readonly Corner[],
  at: number,
  clip: number,
): boolean {
  const a: Corner = ring[at]!;
  for (let i: number = 1; i + 1 < ring.length; ++i) {
    const b: Corner = ring[(at + i) % ring.length]!;
    const c: Corner = ring[(at + i + 1) % ring.length]!;
    const length: number = hypotBinary64(c.x - b.x, c.z - b.z);
    const height: number =
      Math.abs((b.x - a.x) * (c.z - b.z) - (b.z - a.z) * (c.x - b.x)) / length;
    if (height <= 2 * clip) return false;
  }
  return true;
}
