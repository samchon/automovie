import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanHairPicture } from "../scalp-hair/IHumanHairPicture";
import type { IHumanBrowCards } from "./IHumanBrowCards";
import type { IHumanBrowDraw } from "./IHumanBrowDraw";
import type { IHumanBrowSupport } from "./IHumanBrowSupport";
import type { IHumanBrowSurface } from "./IHumanBrowSurface";
import { bindHumanBrowHairs } from "./bindHumanBrowHairs";
import { drawHumanBrowHairs } from "./drawHumanBrowHairs";

/**
 * Cover the hairs of one brow with cards that lie on the skin.
 *
 * The cards are the skin's own triangles under the hairs, so they bend wherever
 * the skin does and never cut into it. The hairs are sorted by their stand into
 * layers. Each layer is one card at the mean stand of its hairs, and shows them
 * as they are seen from the front, the view they were laid out in.
 *
 * @param surface Rest skin.
 * @param rest Hair ribbons on the rest skin, two edges per row.
 * @param support Rest skin under each ribbon vertex.
 * @param rows Rows of each hair from root to tip.
 * @param sign Side of the midline, 1 for the wearer's right.
 * @param front Depth of the eye's centre, metres.
 */
export function coverHumanBrow(
  surface: Pick<IHumanBrowSurface, "indices" | "positions" | "ranges">,
  rest: ArrayLike<number>,
  support: IHumanBrowSupport,
  rows: number,
  sign: number,
  front: number,
): IHumanBrowCards {
  const { positions, indices }: typeof surface = surface;
  const { offsets }: IHumanBrowSupport = support;
  const span: number = 6 * rows;
  const hairs: number = rest.length / span;
  let left: number = Infinity;
  let right: number = -Infinity;
  let low: number = Infinity;
  let high: number = -Infinity;
  let back: number = Infinity;
  for (let i: number = 0; i < rest.length; i += 3) {
    left = Math.min(left, sign * rest[i + 2]!);
    right = Math.max(right, sign * rest[i + 2]!);
    low = Math.min(low, rest[i + 1]!);
    high = Math.max(high, rest[i + 1]!);
    back = Math.min(back, rest[i]!);
  }
  const texel: number = (right - left) / (WIDTH - 2 * GAP);
  const shelf: number = Math.ceil((high - low) / texel) + 2 * GAP;

  // Hairs from the skin outward, and the card of each.
  const stands: Float64Array = new Float64Array(hairs);
  for (let i: number = 0; i < rest.length; i += 3)
    stands[Math.floor(i / span)]! += offsets[i]! / (2 *
    rows);
  const order: number[] = Array.from(stands, (
    _: number,
    hair: number,
  ): number => hair)
    .sort((a: number, b: number): number => stands[a]! - stands[b]! || a - b);
  const layers: number[][] = Array.from(
    { length: LAYERS },
    (_: unknown, layer: number): number[] =>
      order.slice(
        Math.round(layer * hairs / LAYERS),
        Math.round((layer + 1) * hairs / LAYERS),
      ),
  );

  /** Edges of the hairs in the picture, texels: across and down, two per row. */
  const paths: Float64Array = new Float64Array(2 * rest.length / 3);
  layers.forEach((members: readonly number[], layer: number): void => {
    for (const hair of members)
      for (let i: number = 0; i < span; i += 3) {
        const at: number = span * hair + i;
        paths[2 * at / 3] = GAP + (sign * rest[at + 2]! - left) / texel;
        paths[2 * at / 3 + 1] = shelf * layer + GAP + (high - rest[at + 1]!) / texel;
      }
  });
  const height: number = LAYERS * shelf;
  function draw(colors: ArrayLike<number>): IHumanHairPicture {
    return drawHumanBrowHairs(paths, rows, order, colors, WIDTH, height);
  }
  const { shade }: IHumanHairPicture = draw(
    new Float32Array(3 * hairs).fill(1),
  );

  // Foremost triangles in front view that may show a hair.
  const near: number[] = [];
  const middles: number[] = [];
  const ranges = surface.ranges?.(low, high) ?? [[0, indices.length] as const];
  for (const [start, stop] of ranges)
    for (let offset: number = start; offset < stop; offset += 3) {
      const [a, b, c]: number[] = [0, 1, 2].map(
        (k: number): number => 3 * indices[offset + k]!,
      );
      const depths: number[] = [positions[a!]!, positions[b!]!, positions[c!]!];
      const laterals: number[] = [a!, b!, c!].map(
        (at: number): number => sign * positions[at + 2]!,
      );
      const heights: number[] = [a!, b!, c!].map(
        (at: number): number => positions[at + 1]!,
      );
      if (
        Math.max(...depths) < back || Math.max(...laterals) < left || Math.min(...laterals) > right ||
        Math.max(...heights) < low || Math.min(...heights) > high
      ) continue;
      near.push(offset);
      middles.push(
        laterals.reduce((x: number, y: number): number => x + y) / 3,
        heights.reduce((x: number, y: number): number => x + y) / 3,
        0,
      );
    }
  const seen: IHumanBrowSupport = bindHumanBrowHairs(
    surface,
    Float64Array.from(middles),
    sign,
    front,
  );
  const faces: number[] = near.filter((offset: number, i: number): boolean =>
    [0, 1, 2].every(
      (k: number): boolean => seen.corners[3 * i + k] === indices[offset + k],
    ),
  );

  const sources: number[] = [];
  const lifts: number[] = [];
  const uvs: number[] = [];
  const triangles: number[] = [];
  layers.forEach((members: readonly number[], layer: number): void => {
    const lift: number = members.reduce((sum: number, hair: number): number => sum + stands[hair]!, 0) / members.length;
    const known: Map<number, number> = new Map();
    for (const offset of faces) {
      const flat: number[] = [0, 1, 2].flatMap((k: number): number[] => {
        const at: number = 3 * indices[offset + k]!;
        return [GAP + (sign * positions[at + 2]! - left) / texel, GAP + (high - positions[at + 1]!) / texel];
      });
      if (!shows(flat, layer)) continue;
      const [a, b, c]: number[] = [0, 1, 2].map((k: number): number => {
        const vertex: number = indices[offset + k]!;
        let own: number | undefined = known.get(vertex);
        if (own === undefined) {
          own = sources.length;
          known.set(vertex, own);
          sources.push(vertex);
          lifts.push(lift);
          uvs.push(flat[2 * k]! / WIDTH, (shelf * layer + flat[2 * k + 1]!) / height);
        }
        return own;
      });
      // The picture of the wearer's right side is the front view upside down, and
      // that of the left side is mirrored.
      triangles.push(a!, ...(sign * area(flat) > 0 ? [b!, c!] : [c!, b!]));
    }
  });
  const count: number = sources.length;
  return {
    count,
    vertices: Uint32Array.from(new Set(sources)).sort(),
    sources: Uint32Array.from(sources),
    uvs: Float32Array.from(uvs),
    indices: Uint32Array.from(triangles),
    draw,
    sample(
      posed: ArrayLike<number>,
      out: IHumanBrowDraw = { positions: new Float32Array(3 * count), normals: new Float32Array(3 * count) },
      turn: IAutoMovieQuaternion = IDENTITY,
    ): IHumanBrowDraw {
      const forward: IAutoMovieVector3 = AutoMovieGeometryQuaternion.rotateVector(turn, { x: 1, y: 0, z: 0 });
      const { normals }: IHumanBrowDraw = out;
      normals.fill(0);
      for (let i: number = 0; i < triangles.length; i += 3) {
        const corners: number[] = [triangles[i]!, triangles[i + 1]!, triangles[i + 2]!];
        const [a, b, c]: number[] = corners.map((corner: number): number => 3 * sources[corner]!);
        const ux: number = posed[b!]! - posed[a!]!;
        const uy: number = posed[b! + 1]! - posed[a! + 1]!;
        const uz: number = posed[b! + 2]! - posed[a! + 2]!;
        const vx: number = posed[c!]! - posed[a!]!;
        const vy: number = posed[c! + 1]! - posed[a! + 1]!;
        const vz: number = posed[c! + 2]! - posed[a! + 2]!;
        // Square millimetres, which single precision adds without loss.
        for (const corner of corners) {
          normals[3 * corner]! += 1e6 * (uy * vz - uz * vy);
          normals[3 * corner + 1]! += 1e6 * (uz * vx - ux * vz);
          normals[3 * corner + 2]! += 1e6 * (ux * vy - uy * vx);
        }
      }
      for (let i: number = 0; i < count; ++i) {
        const at: number = 3 * sources[i]!;
        out.positions[3 * i] = posed[at]! + lifts[i]! * forward.x;
        out.positions[3 * i + 1] = posed[at + 1]! + lifts[i]! * forward.y;
        out.positions[3 * i + 2] = posed[at + 2]! + lifts[i]! * forward.z;
        const [x, y, z]: [number, number, number] = [normals[3 * i]!, normals[3 * i + 1]!, normals[3 * i + 2]!];
        const size: number = Math.sqrt(x * x + y * y + z * z) || 1;
        for (let axis: number = 0; axis < 3; ++axis)
          normals[3 * i + axis]! /= size;
      }
      return out;
    },
  };

  /** Whether a triangle of a layer holds the middle of a covered texel. */
  function shows(flat: readonly number[], layer: number): boolean {
    const [ax, ay, bx, by, cx, cy]: readonly number[] = flat;
    const whole: number = area(flat);
    if (whole === 0) return false;
    for (
      let row: number = Math.max(0, Math.floor(Math.min(ay!, by!, cy!)));
      row < Math.min(shelf, Math.max(ay!, by!, cy!));
      ++row
    )
      for (
        let column: number = Math.max(0, Math.floor(Math.min(ax!, bx!, cx!)));
        column < Math.min(WIDTH, Math.max(ax!, bx!, cx!));
        ++column
      ) {
        if (shade[4 * (WIDTH * (shelf * layer +
          row) +
          column) +
          3] === 0)
          continue;
        const x: number = column + 0.5;
        const y: number = row + 0.5;
        const r: number = area([ax!, ay!, x, y, cx!, cy!]) / whole;
        const s: number = area([ax!, ay!, bx!, by!, x, y]) / whole;
        if (Math.min(r, s, 1 - r - s) >= -1e-9) return true;
      }
    return false;
  }
}

/** Twice the signed area of a flat triangle. */
function area([ax, ay, bx, by, cx, cy]: readonly number[]): number {
  return (bx! - ax!) * (cy! - ay!) - (by! - ay!) * (cx! - ax!);
}

const IDENTITY: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };

/** Cards over one another. */
const LAYERS: number = 3;

/** Texels along a brow, which makes one as wide as a thin hair. */
const WIDTH: number = 1024;

/** Empty texels around a card's picture, for three smaller levels. */
const GAP: number = 4;
