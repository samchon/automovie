import type {
  IAutoMovieHeightRule,
  IAutoMovieMeshQueryHierarchy,
  IAutoMovieTessellation,
  IAutoMovieVector3,
} from "@automovie/interface";

import * as AutoMovieGeometryBinary64Operations from "../../operations/AutoMovieGeometryBinary64Operations";
import type * as AutoMovieGeometryGradedGroundOperations from "../../operations/AutoMovieGeometryGradedGroundOperations";
import * as AutoMovieGeometrySurfaceGroundOperations from "../../operations/AutoMovieGeometrySurfaceGroundOperations";
import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import { cap } from "../loft/engineLoftTopology/cap";
import { buildMeshQueryHierarchy } from "../mesh-query-hierarchy/buildMeshQueryHierarchy";
import { horizontalDistance } from "../vectors/vector3/horizontalDistance";
import type { IBedEdge } from "./IBedEdge";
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
    ({ polygon, edges }: IGroundBed, i: number): IBorder =>
      createBorder(i, polygon, edges),
  );
  const borders: readonly IBorder[] = faces.flatMap(
    ({ pieces }: IGroundFace, i: number): IBorder[] =>
      pieces.map((piece: readonly Corner[]): IBorder => createBorder(i, piece)),
  );
  // Cut both sides separately so neither an off-lattice crest nor a shoulder
  // is bridged by a facet. A segment endpoint cuts its target profile too.
  const strips: IBorder[] = [];
  for (const line of ground.lines ?? []) {
    for (const [i, a] of line.points.entries()) {
      const b = line.points[i + 1] ?? (line.closed ? line.points[0] : undefined);
      if (!b) continue;
      const length = horizontalDistance(a, b);
      if (!length) continue;
      const dx = (a.z - b.z) * line.falloffWidth / length;
      const dz = (b.x - a.x) * line.falloffWidth / length;
      strips.push(
        createBorder(i, [a, b, { x: b.x + dx, z: b.z + dz }, { x: a.x + dx, z: a.z + dz }]),
        createBorder(i, [b, a, { x: a.x - dx, z: a.z - dz }, { x: b.x - dx, z: b.z - dz }]),
      );
    }
  }
  const stripIndex = prepareBorderIndex(strips);
  const bedIndex = prepareBorderIndex(beds);
  const borderIndex = prepareBorderIndex(borders);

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
    const c0: number = latticeIndex(triangles.corners[k]!, triangles.corners[k + 1]!);
    const c1: number = latticeIndex(triangles.corners[k + 2]!, triangles.corners[k + 3]!);
    const c2: number = latticeIndex(triangles.corners[k + 4]!, triangles.corners[k + 5]!);
    const corners: readonly [number, number, number] = [c0, c1, c2];
    const parts: readonly IPart[] = divideLeaf(
      [weld.points[c0]!, weld.points[c1]!, weld.points[c2]!],
      corners,
    );
    const inner: readonly number[] = collectInnerPoints(corners, parts);
    leaves.push({ corners, parts, inner });
    if (inner.length === 0) continue;
    for (let e: number = 0; e < 3; ++e) {
      const from: number = corners[e]!;
      const to: number = corners[(e + 1) % 3]!;
      const a: Corner = weld.points[from]!;
      const b: Corner = weld.points[to]!;
      const dx: number = b.x - a.x;
      const dz: number = b.z - a.z;
      const length: number = hypotBinary64(dx, dz);
      const tx: number = dx / length;
      const tz: number = dz / length;
      let key: number | undefined;
      let known: Set<number> | undefined;
      for (const point of inner) {
        if (point === from || point === to) continue;
        const p: Corner = weld.points[point]!;
        const px: number = p.x - a.x;
        const pz: number = p.z - a.z;
        const alongEdge: number = px * tx + pz * tz;
        const aside: number = px * tz - pz * tx;
        if (Math.abs(aside) <= clip && alongEdge > 0 && alongEdge < length) {
          if (key === undefined) {
            key = keyEdge(from, to);
            known = onEdges.get(key);
          }
          if (known === undefined) {
            known = new Set([point]);
            onEdges.set(key, known);
          } else known.add(point);
        }
      }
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
    const points: Set<number> = new Set(leaf.inner);
    for (let e: number = 0; e < 3; ++e) {
      const from: number = leaf.corners[e]!;
      const to: number = leaf.corners[(e + 1) % 3]!;
      const shared: Set<number> | undefined = onEdges.get(keyEdge(from, to));
      if (shared !== undefined)
        for (const point of shared) points.add(point);
    }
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
        parcel.edges,
      );
      parts = inside === null ? [] : [{ ring: inside, face: rest, bed: null }];
    }
    if (parts.length > 0) {
      for (const strip of stripIndex(box)) {
        cut = true;
        parts = parts.flatMap((part) => divideDraft(part, strip, {}, clip));
      }
      for (const bed of bedIndex(box)) {
        cut = true;
        parts = parts.flatMap((part: IDraft): readonly IDraft[] =>
          part.bed !== null ? [part] : divideDraft(part, bed, { bed: bed.of }, clip),
        );
      }
      for (const border of borderIndex(box)) {
        cut = true;
        parts = parts.flatMap((part: IDraft): readonly IDraft[] =>
          part.face !== rest
            ? [part]
            : divideDraft(part, border, { face: border.of }, clip),
        );
      }
    }
    if (!cut) return [{ ring: corners, face: rest, bed: null, bedIndex: -1 }];
    return parts.map(({ ring, face, bed }: IDraft): IPart => {
      const indices: readonly number[] = ring.map(weld.index);
      return {
        ring: indices.filter(
          (index: number, i: number): boolean =>
            index !== indices[(i + 1) % indices.length],
        ),
        face,
        bed: bed === null ? null : ground.beds[bed]!,
        bedIndex: bed ?? -1,
      };
    });
  }

  /** Adds one part, with the corners that its neighbours have on its edges. */
  function drawPart(
    mesh: IMesh,
    part: IPart,
    points: ReadonlySet<number>,
  ): void {
    let ring: readonly number[];
    if (points.size === 0) {
      ring = part.ring;
    } else {
      const expanded: number[] = [];
      const partLen: number = part.ring.length;
      for (let i: number = 0; i < partLen; ++i) {
        const from: number = part.ring[i]!;
        const to: number = part.ring[(i + 1) % partLen]!;
        expanded.push(from);
        const a: Corner = weld.points[from]!;
        const b: Corner = weld.points[to]!;
        const dx: number = b.x - a.x;
        const dz: number = b.z - a.z;
        const length: number = hypotBinary64(dx, dz);
        const tx: number = dx / length;
        const tz: number = dz / length;
        const found: (readonly [at: number, point: number])[] = [];
        for (const point of points) {
          if (point === from || point === to) continue;
          const p: Corner = weld.points[point]!;
          const px: number = p.x - a.x;
          const pz: number = p.z - a.z;
          const alongEdge: number = px * tx + pz * tz;
          const aside: number = px * tz - pz * tx;
          if (Math.abs(aside) <= clip && alongEdge > 0 && alongEdge < length)
            found.push([alongEdge, point]);
        }
        if (found.length > 1)
          found.sort((u, v): number => u[0] - v[0]);
        for (const [, point] of found) expanded.push(point);
      }
      ring = expanded;
    }
    if (ring.length < 3) return;
    const corners: readonly Corner[] = ring.map(
      (index: number): Corner => weld.points[index]!,
    );
    const start: number = findFanCorner(corners, clip);
    const vertices: readonly number[] = ring.map((index: number): number =>
      vertexOf(mesh, part.bed, part.bedIndex, index, corners),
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
    let sumX: number = 0;
    let sumZ: number = 0;
    for (const { x: px, z: pz } of corners) {
      sumX += px;
      sumZ += pz;
    }
    const middle: number = addVertex(
      mesh,
      part.bed,
      sumX / corners.length,
      sumZ / corners.length,
    );
    cap(mesh.indices, vertices, middle, false);
  }

  function vertexOf(
    mesh: IMesh,
    bed: IGroundBed | null,
    bedOrdinal: number,
    index: number,
    corners: readonly Corner[],
  ): number {
    const key: number = (bedOrdinal + 1) * stride + index;
    const known: number | undefined = mesh.vertices.get(key);
    if (known !== undefined) return known;
    const { x: px, z: pz }: Corner = weld.points[index]!;
    const slope = ground.at(px, pz, bed);
    if (slope.across && slope.sides) {
      // Each part is convex. Its centre lies strictly on the side it draws.
      let offset = 0;
      for (const p of corners)
        offset += (p.x - px) * slope.across.x + (p.z - pz) * slope.across.z;
      const side = offset > 0 ? 1 : 0;
      const sideKey = -1 - 2 * key - side;
      const existing = mesh.vertices.get(sideKey);
      if (existing !== undefined) return existing;
      const vertex = addVertex(mesh, bed, px, pz, { value: slope.value, ...slope.sides[side]! });
      mesh.vertices.set(sideKey, vertex);
      return vertex;
    }
    const vertex: number = addVertex(mesh, bed, px, pz, slope);
    mesh.vertices.set(key, vertex);
    return vertex;
  }

  function addVertex(
    mesh: IMesh,
    bed: IGroundBed | null,
    px: number,
    pz: number,
    slope: IGroundSlope = ground.at(px, pz, bed),
  ): number {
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
type IClipEdge = Pick<IBedEdge, "from" | "nx" | "nz">;

/** A convex area with the index of what it belongs to. */
interface IBorder {
  readonly of: number;
  readonly ring: readonly Corner[];
  readonly edges: readonly IClipEdge[];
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
  readonly bedIndex: number;
}

/** A triangle of the division and what it was cut into. */
interface ILeaf {
  readonly corners: readonly [number, number, number];
  readonly parts: readonly IPart[];
  readonly inner: readonly number[];
}

/** A mesh as it grows, with its vertices by bed and point. */
interface IMesh {
  readonly positions: number[];
  readonly normals: number[];
  readonly indices: number[];
  readonly vertices: Map<number, number>;
}

function createBorder(
  of: number,
  ring: readonly Corner[],
  precomputed?: readonly IClipEdge[],
): IBorder {
  const edges: readonly IClipEdge[] =
    precomputed ??
    ring.map((from: Corner, i: number): IClipEdge => {
      const to: Corner = ring[(i + 1) % ring.length]!;
      const length: number = horizontalDistance(from, to);
      return { from, nx: (to.z - from.z) / length, nz: (from.x - to.x) / length };
    });
  return { of, ring, edges, box: boxOf(ring) };
}

function prepareBorderIndex(
  items: readonly IBorder[],
): (box: IBox) => readonly IBorder[] {
  if (items.length === 0) return () => [];
  if (items.length <= 8)
    return (box: IBox): readonly IBorder[] => {
      const hits: IBorder[] = [];
      for (const item of items)
        if (meet(item.box, box)) hits.push(item);
      return hits;
    };
  interface IEntry extends IAutoMovieMeshQueryHierarchy.IEntry {
    readonly index: number;
  }
  const root: IAutoMovieMeshQueryHierarchy<IEntry> = buildMeshQueryHierarchy(
    items.map(({ box }: IBorder, index: number): IEntry => {
      const low: number[] = [box.minX, 0, box.minZ];
      return { index, low, high: [box.maxX, 0, box.maxZ], centre: low };
    }),
  );
  return (box: IBox): readonly IBorder[] => {
    const stack: IAutoMovieMeshQueryHierarchy<IEntry>[] = [root];
    const hits: number[] = [];
    while (stack.length > 0) {
      const node = stack.pop()!;
      if (
        !(
          node.low[0]! < box.maxX &&
          box.minX < node.high[0]! &&
          node.low[2]! < box.maxZ &&
          box.minZ < node.high[2]!
        )
      )
        continue;
      if (node.type === "branch") stack.push(node.left, node.right);
      else
        for (const entry of node.triangles)
          if (
            entry.low[0]! < box.maxX &&
            box.minX < entry.high[0]! &&
            entry.low[2]! < box.maxZ &&
            box.minZ < entry.high[2]!
          )
            hits.push(entry.index);
    }
    if (hits.length > 1) hits.sort((a: number, b: number): number => a - b);
    return hits.map((i: number): IBorder => items[i]!);
  };
}

function collectInnerPoints(
  corners: readonly [number, number, number],
  parts: readonly IPart[],
): readonly number[] {
  const [c0, c1, c2] = corners;
  const seen: Set<number> = new Set();
  const out: number[] = [];
  for (const { ring } of parts)
    for (const index of ring)
      if (index !== c0 && index !== c1 && index !== c2 && !seen.has(index)) {
        seen.add(index);
        out.push(index);
      }
  return out;
}

function boxOf(ring: readonly Corner[]): IBox {
  let minX: number = Infinity;
  let minZ: number = Infinity;
  let maxX: number = -Infinity;
  let maxZ: number = -Infinity;
  for (const { x, z } of ring) {
    minX = Math.min(minX, x);
    minZ = Math.min(minZ, z);
    maxX = Math.max(maxX, x);
    maxZ = Math.max(maxZ, z);
  }
  return { minX, minZ, maxX, maxZ };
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
    border.edges,
  );
  return [
    ...(inside === null ? [] : [{ ...part, ...inner, ring: inside }]),
    ...outside.map(
      (ring: readonly Corner[]): IDraft => ({ ...part, ring }),
    ),
  ];
}

function keyEdge(from: number, to: number): number {
  return Math.min(from, to) * powBinary64(2, 26) + Math.max(from, to);
}

/** Find the first corner from which a convex ring fans out cleanly, computing each edge length once. */
function findFanCorner(ring: readonly Corner[], clip: number): number {
  const count: number = ring.length;
  const edgeDx: Float64Array = new Float64Array(count);
  const edgeDz: Float64Array = new Float64Array(count);
  const edgeLen: Float64Array = new Float64Array(count);
  for (let j: number = 0; j < count; ++j) {
    const b: Corner = ring[j]!;
    const c: Corner = ring[(j + 1) % count]!;
    const dx: number = c.x - b.x;
    const dz: number = c.z - b.z;
    edgeDx[j] = dx;
    edgeDz[j] = dz;
    edgeLen[j] = hypotBinary64(dx, dz);
  }
  const threshold: number = 2 * clip;
  search: for (let at: number = 0; at < count; ++at) {
    const a: Corner = ring[at]!;
    for (let i: number = 1; i + 1 < count; ++i) {
      const idx: number = (at + i) % count;
      const b: Corner = ring[idx]!;
      const height: number =
        Math.abs((b.x - a.x) * edgeDz[idx]! - (b.z - a.z) * edgeDx[idx]!) /
        edgeLen[idx]!;
      if (height <= threshold) continue search;
    }
    return at;
  }
  return -1;
}
