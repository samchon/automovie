import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieMesh,
} from "@automovie/interface";

import type { IHumanAppearanceFinding } from "../appearance-model/IHumanAppearanceFinding";
import type { IHumanHairShade } from "./IHumanHairShade";
import type { coverHumanScalp } from "./coverHumanScalp";
import { fitHumanVertexFields } from "./fitHumanVertexFields";

/**
 * Give the vertex colours of a skin under a cut its hair's colour and shade.
 *
 * The scalp between the hairs, along a part and at the crown otherwise shows
 * as bright as a bare forehead. The hair's shade is finer than the triangles of
 * the neck, so its vertices take the values that draw it best between them. The share
 * of the skin that its hair covers takes the colour of the hair first.
 *
 * The shade is that of the rest pose, so it holds only where the skin moves with the hair.
 * Elsewhere, as on the neck, the drawing works it out for each pose.
 *
 * @param mesh Skin at rest, figure metres, its vertices in any order. Without
 *   normals its faces give them. Copies of a vertex along a seam take one value.
 * @param rides Share of a vertex that moves with the hair, zero to one.
 * @returns Fit each cut to this skin, then paint it in any colour.
 */
export function prepareHumanScalpTint(
  mesh: Pick<IAutoMovieMesh, "colors" | "indices" | "normals" | "physicalVertices" | "positions">,
  rides: (vertex: number) => number,
): (
  reach: IHumanHairShade["reach"],
  cover?: ReturnType<typeof coverHumanScalp>,
  findings?: IHumanAppearanceFinding[],
) => IScalpPaint {
  const { colors, positions }: typeof mesh = mesh;
  const count: number = positions.length / 3;
  const indices: ArrayLike<number> = mesh.indices ??
    Uint32Array.from({ length: count }, (
    _: unknown,
    v: number,
  ): number => v);
  const normals: ArrayLike<number> = mesh.normals ??
    sumFaceNormals(positions, indices);
  // The first copy of every vertex stands for all of them.
  const { vertices }: ReturnType<typeof AutoMovieGeometryMath.resolveMeshPhysicalVertices> =
    AutoMovieGeometryMath.resolveMeshPhysicalVertices(mesh);
  const first: Map<number, number> = new Map();
  const leader: Uint32Array = Uint32Array.from(
    { length: count },
    (_: unknown, v: number): number => {
      const known: number | undefined = first.get(vertices[v]!);
      if (known !== undefined) return known;
      first.set(vertices[v]!, v);
      return v;
    },
  );
  const merged: Uint32Array = Uint32Array.from(
    indices,
    (v: number): number => leader[v]!,
  );
  let ring: readonly (readonly number[])[] | undefined;
  return (reach, cover, findings) => {
    const point: AutoMovieVector3Tuple = [0, 0, 0];
    const normal: AutoMovieVector3Tuple = [0, 0, 0];
    // Corners only contribute to the maximum, so a field needs each one
    // once. Keep the original vertex id as seam copies can face different ways.
    const seen: Uint8Array = new Uint8Array(count);
    const fitted: ReturnType<typeof fitHumanVertexFields> = fitHumanVertexFields(
      positions,
      merged,
      SPACING,
      cover === undefined ? 1 : 2,
      (
        triangle: number,
        a: number,
        b: number,
        c: number,
        active: readonly boolean[],
        out: Float64Array,
      ): void => {
        const i: number = 3 * indices[3 * triangle]!;
        const j: number = 3 * indices[3 * triangle + 1]!;
        const k: number = 3 * indices[3 * triangle + 2]!;
        let shadow: boolean = active[0]!;
        let dye: boolean = active[1] ?? false;
        const corner: number = a === 1 ? i : b === 1 ? j : c === 1 ? k : -1;
        if (corner >= 0) {
          const v: number = corner / 3;
          const flags: number = seen[v]!;
          if (shadow && (flags & 1)) {
            out[0] = 0;
            shadow = false;
          }
          if (dye && (flags & 2)) {
            out[1] = 0;
            dye = false;
          }
          if (!shadow && !dye) return;
          seen[v] = flags | (shadow ? 1 : 0) | (dye ? 2 : 0);
        }
        point[0] = a * positions[i]! + b * positions[j]! + c * positions[k]!;
        point[1] = a * positions[i + 1]! + b * positions[j + 1]! + c * positions[k + 1]!;
        point[2] = a * positions[i + 2]! + b * positions[j + 2]! + c * positions[k + 2]!;
        if (shadow) {
          const nx: number = a * normals[i]! + b * normals[j]! + c * normals[k]!;
          const ny: number = a * normals[i + 1]! + b * normals[j + 1]! + c * normals[k + 1]!;
          const nz: number = a * normals[i + 2]! + b * normals[j + 2]! + c * normals[k + 2]!;
          const size: number = AutoMovieGeometryMath.hypot(nx, ny, nz) || 1;
          normal[0] = nx / size;
          normal[1] = ny / size;
          normal[2] = nz / size;
          out[0] = 1 - reach(point, normal);
        }
        if (cover !== undefined && dye) out[1] = cover(point);
      },
      cover === undefined ? [reach.bounds] : [reach.bounds, cover.bounds],
    );
    fitted.forEach(({ residual }, field: number): void => {
      if (residual !== null) findings?.push({
        path: field === 0 ? "hair.shadow" : "hair.dye",
        reason: `The scalp fit stopped with relative residual ${residual}. The last fitted values are used.`,
      });
    });
    const rawDark: Float64Array = fitted[0]!.values;
    const rawDyed: Float64Array | null = cover === undefined ? null : fitted[1]!.values;
    const neighbours = rawDyed === null ? null : (ring ??= buildNeighbours(count, merged));
    const dark: Float64Array = neighbours === null
      ? rawDark
      : softenPartCrease(rawDark, positions, neighbours, PART_SHADOW_BLEND);
    const dyed: Float64Array | null = rawDyed === null
      ? null
      : softenPartCrease(rawDyed, positions, neighbours!, PART_TINT_BLEND);
    // The fit belongs to the cut. Every seam copy takes the light of its
    // leader but mixes the pigment with its own original colour.
    for (let v: number = 0; v < count; ++v)
      if (leader[v] === v && dark[v] !== 0) dark[v]! *= rides(v);
    function write(
      out: { [index: number]: number; readonly length: number },
      original: ArrayLike<number> | null | undefined,
      stride: number,
      source: ArrayLike<number> | undefined,
      factors?: readonly [number, number, number],
    ): void {
      for (let at: number = 0, vertex: number = 0; at < out.length; at += stride, ++vertex) {
        const v: number = leader[source?.[vertex] ?? vertex]!;
        const light: number = 1 - dark[v]!;
        for (let axis: number = 0; axis < 3; ++axis) {
          const i: number = at + axis;
          const own: number = original?.[i] ?? 1;
          const mixed: number = dyed === null || factors === undefined
            ? own
            : own + dyed[v]! * (Math.min(1, factors[axis]!) - own);
          out[i] = light * mixed;
        }
      }
    }
    return Object.assign((factors?: readonly [number, number, number]): number[] => {
      const out: number[] = new Array<number>(positions.length);
      write(out, colors, 3, undefined, factors);
      return out;
    }, { write });
  };
}

/** One cut fitted to the skin, shared by the model and its drawn copies. */
interface IScalpPaint {
  (factors?: readonly [number, number, number]): number[];

  /** Paint RGB only, mapping each drawn vertex to its prepared skin vertex. */
  write(
    out: { [index: number]: number; readonly length: number },
    original: ArrayLike<number> | null | undefined,
    stride: number,
    source: ArrayLike<number> | undefined,
    factors?: readonly [number, number, number],
  ): void;
}

/** Sum the faces around every vertex, each weighted by its area. */
function sumFaceNormals(
  positions: ArrayLike<number>,
  indices: ArrayLike<number>,
): Float64Array {
  const out: Float64Array = new Float64Array(positions.length);
  for (let i: number = 0; i < indices.length; i += 3) {
    const [a, b, c]: number[] = [0, 1, 2].map(
      (k: number): number => 3 * indices[i + k]!,
    );
    const [ux, uy, uz]: number[] = [0, 1, 2].map(
      (k: number): number => positions[b! + k]! - positions[a! + k]!,
    );
    const [vx, vy, vz]: number[] = [0, 1, 2].map(
      (k: number): number => positions[c! + k]! - positions[a! + k]!,
    );
    for (const vertex of [a!, b!, c!]) {
      out[vertex]! += uy! * vz! - uz! * vy!;
      out[vertex + 1]! += uz! * vx! - ux! * vz!;
      out[vertex + 2]! += ux! * vy! - uy! * vx!;
    }
  }
  return out;
}

/**
 * Collect unique 1-ring neighbours of every leader vertex across the surface mesh.
 */
function buildNeighbours(count: number, indices: Uint32Array): number[][] {
  const out: number[][] = Array.from({ length: count }, (): number[] => []);
  const add = (a: number, b: number): void => {
    if (a === b) return;
    const list: number[] = out[a]!;
    if (!list.includes(b)) list.push(b);
  };
  for (let i: number = 0; i < indices.length; i += 3) {
    const a: number = indices[i]!;
    const b: number = indices[i + 1]!;
    const c: number = indices[i + 2]!;
    add(a, b);
    add(b, a);
    add(b, c);
    add(c, b);
    add(c, a);
    add(a, c);
  }
  return out;
}

/**
 * Feather narrow interior part valleys where dense hair surrounds both opposite sides
 * of a vertex, leaving one-sided hairline boundaries and bare forehead skin untouched.
 * Two passes close part creases up to two mesh rings wide without bleeding past edges.
 */
function softenPartCrease(
  field: Float64Array,
  positions: ArrayLike<number>,
  neighbours: readonly (readonly number[])[],
  blend: number,
): Float64Array {
  let current: Float64Array = field.slice();
  for (let pass: number = 0; pass < 2; ++pass) {
    const next: Float64Array = current.slice();
    for (let v: number = 0; v < current.length; ++v) {
      const ring: readonly number[] = neighbours[v]!;
      if (ring.length < 2) continue;
      const own: number = current[v]!;
      const px: number = positions[3 * v]!;
      const py: number = positions[3 * v + 1]!;
      const pz: number = positions[3 * v + 2]!;
      let bridge: number = own;
      for (let i: number = 0; i < ring.length; ++i) {
        const a: number = ring[i]!;
        const va: number = current[a]!;
        if (va <= bridge) continue;
        const ax: number = positions[3 * a]! - px;
        const ay: number = positions[3 * a + 1]! - py;
        const az: number = positions[3 * a + 2]! - pz;
        const al: number = AutoMovieGeometryMath.hypot(ax, ay, az);
        if (al < 1e-9) continue;
        for (let j: number = i + 1; j < ring.length; ++j) {
          const b: number = ring[j]!;
          const floor: number = Math.min(va, current[b]!);
          if (floor <= bridge) continue;
          const bx: number = positions[3 * b]! - px;
          const by: number = positions[3 * b + 1]! - py;
          const bz: number = positions[3 * b + 2]! - pz;
          const bl: number = AutoMovieGeometryMath.hypot(bx, by, bz);
          if (bl < 1e-9) continue;
          if ((ax * bx + ay * by + az * bz) / (al * bl) < -0.5) bridge = floor;
        }
      }
      if (bridge > own) next[v] = own + blend * (bridge - own);
    }
    current = next;
  }
  return current;
}

/** Half a cell of the grid that holds the hair, metres. */
const SPACING: number = 0.0025;

/** Share by which an interior hair part blends toward the coverage flanking both sides. */
const PART_TINT_BLEND: number = 0.88;

/** Share by which an interior hair part blends toward the shadow flanking both sides. */
const PART_SHADOW_BLEND: number = 0.72;
