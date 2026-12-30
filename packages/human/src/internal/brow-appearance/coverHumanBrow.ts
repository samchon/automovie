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
  for (let i: number = 0; i < rest.length; i += 3) {
    left = Math.min(left, sign * rest[i + 2]!);
    right = Math.max(right, sign * rest[i + 2]!);
    low = Math.min(low, rest[i + 1]!);
    high = Math.max(high, rest[i + 1]!);
  }
  const texel: number = Math.max(right - left, high - low) / (WIDTH -
    2 * GAP) ||
    1;
  const shelf: number = (hairs ? Math.ceil((high - low) / texel) : 0) + 2 * GAP;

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
  // Card trimming only needs alpha coverage, avoiding full RGB/sRGB rasterization of a white atlas.
  const cover: Float32Array = markCover(paths, rows, order, WIDTH, LAYERS * shelf);

  // Foremost triangles in front view that may show a hair.
  const near: number[] = [];
  const middles: number[] = [];
  const ranges = !hairs
    ? []
    : (surface.ranges?.(low, high) ?? [[0, indices.length] as const]);
  for (const [start, stop] of ranges)
    for (let offset: number = start; offset < stop; offset += 3) {
      const [a, b, c]: number[] = [0, 1, 2].map(
        (k: number): number => 3 * indices[offset + k]!,
      );
      const laterals: number[] = [a!, b!, c!].map(
        (at: number): number => sign * positions[at + 2]!,
      );
      const heights: number[] = [a!, b!, c!].map(
        (at: number): number => positions[at + 1]!,
      );
      if (
        Math.max(...laterals) < left || Math.min(...laterals) > right ||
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
    right - left,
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
  const starts: number[] = [];
  layers.forEach((members: readonly number[], layer: number): void => {
    starts.push(uvs.length);
    if (members.length === 0) return;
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
          uvs.push(flat[2 * k]!, flat[2 * k + 1]!);
        }
        return own;
      });
      // The picture of the wearer's right side is the front view upside down, and
      // that of the left side is mirrored.
      triangles.push(a!, ...(sign * area(flat) > 0 ? [b!, c!] : [c!, b!]));
    }
  });
  starts.push(uvs.length);

  // A whole skin triangle can reach beyond the hairs it carries. Leave
  // enough blank texels between layers for either neighbour's overhang.
  // The blank space can be shared. Choose the smaller of the two atlases.
  function pack(axis: number, size: number): number[] {
    const offsets: number[] = [0];
    let below: number = 0;
    for (let layer: number = 0; layer < LAYERS; ++layer) {
      let low: number = 0;
      let high: number = size;
      for (let i: number = starts[layer]! + axis; i < starts[layer + 1]!; i += 2) {
        low = Math.min(low, uvs[i]!);
        high = Math.max(high, uvs[i]!);
      }
      if (layer > 0) offsets.push(offsets[layer - 1]! + size + Math.ceil(Math.max(below, -low)));
      below = high - size;
    }
    return offsets;
  }
  const across: number[] = pack(0, WIDTH);
  const down: number[] = pack(1, shelf);
  const wide: number = across[LAYERS - 1]! + WIDTH;
  const tall: number = down[LAYERS - 1]! + shelf;
  const horizontal: boolean = wide * shelf < tall * WIDTH;
  const width: number = horizontal ? wide : WIDTH;
  const height: number = horizontal ? shelf : tall;
  layers.forEach((members: readonly number[], layer: number): void => {
    const x: number = horizontal ? across[layer]! : 0;
    const y: number = horizontal ? 0 : down[layer]!;
    for (let i: number = starts[layer]!; i < starts[layer + 1]!; i += 2) {
      uvs[i] = (x + uvs[i]!) / width;
      uvs[i + 1] = (y + uvs[i + 1]!) / height;
    }
    // Integral translations keep the coverage used for trimming intact.
    if (x === 0 && y === shelf * layer) return;
    for (const hair of members)
      for (let i: number = 4 * rows * hair; i < 4 * rows * (hair + 1); i += 2) {
        paths[i]! += x;
        paths[i + 1]! += y - shelf * layer;
      }
  });
  function draw(colors: ArrayLike<number>): IHumanHairPicture {
    return drawHumanBrowHairs(paths, rows, order, colors, width, height);
  }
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
    const invWhole: number = 1 / whole;
    const layerRow: number = shelf * layer;
    for (
      let row: number = Math.max(0, Math.floor(Math.min(ay!, by!, cy!)));
      row < Math.min(shelf, Math.max(ay!, by!, cy!));
      ++row
    ) {
      const rowOffset: number = WIDTH * (layerRow + row);
      const y: number = row + 0.5;
      for (
        let column: number = Math.max(0, Math.floor(Math.min(ax!, bx!, cx!)));
        column < Math.min(WIDTH, Math.max(ax!, bx!, cx!));
        ++column
      ) {
        if (Math.round(255 * cover[rowOffset + column]!) === 0)
          continue;
        const x: number = column + 0.5;
        const r: number = ((x - ax!) * (cy! - ay!) - (y - ay!) * (cx! - ax!)) * invWhole;
        const s: number = ((bx! - ax!) * (y - ay!) - (by! - ay!) * (x - ax!)) * invWhole;
        if (Math.min(r, s, 1 - r - s) >= -1e-9) return true;
      }
    }
    return false;
  }
}

/** Alpha-only coverage raster matching `drawHumanBrowHairs` alpha channel without RGB or sRGB work. */
function markCover(
  paths: Float64Array,
  rows: number,
  order: readonly number[],
  width: number,
  height: number,
): Float32Array {
  const cover: Float32Array = new Float32Array(width * height);
  for (const hair of order)
    for (let row: number = 1; row < rows; ++row) {
      const at: number = 4 * (rows * hair + row);
      const x0: number = (paths[at - 4]! + paths[at - 2]!) / 2;
      const y0: number = (paths[at - 3]! + paths[at - 1]!) / 2;
      const x1: number = (paths[at]! + paths[at + 2]!) / 2;
      const y1: number = (paths[at + 1]! + paths[at + 3]!) / 2;
      const dx0: number = paths[at - 2]! - paths[at - 4]!;
      const dy0: number = paths[at - 1]! - paths[at - 3]!;
      const h0: number = Math.sqrt(dx0 * dx0 + dy0 * dy0) / 2;
      const dx1: number = paths[at + 2]! - paths[at]!;
      const dy1: number = paths[at + 3]! - paths[at + 1]!;
      const h1: number = Math.sqrt(dx1 * dx1 + dy1 * dy1) / 2;
      const sx: number = x1 - x0;
      const sy: number = y1 - y0;
      const length: number = Math.sqrt(sx * sx + sy * sy);
      if (length === 0) continue;
      const dx: number = (x1 - x0) / length;
      const dy: number = (y1 - y0) / length;
      const reach: number = Math.max(h0, h1) + 1;
      const bottom: number = Math.min(height, Math.max(y0, y1) + reach);
      const right: number = Math.min(width, Math.max(x0, x1) + reach);
      for (
        let v: number = Math.max(0, Math.floor(Math.min(y0, y1) - reach));
        v < bottom;
        ++v
      ) {
        const rowOffset: number = width * v;
        const py: number = v + 0.5 - y0;
        for (
          let u: number = Math.max(0, Math.floor(Math.min(x0, x1) - reach));
          u < right;
          ++u
        ) {
          const cell: number = rowOffset + u;
          if (Math.round(255 * cover[cell]!) > 0) continue;
          const px: number = u + 0.5 - x0;
          const along: number = px * dx + py * dy;
          if (along < 0 || along >= length) continue;
          const across: number = px * dy - py * dx;
          const half: number = h0 + (h1 - h0) * along / length;
          const share: number = Math.min(across + 0.5, half) -
            Math.max(across - 0.5, -half);
          if (share <= 0) continue;
          cover[cell]! += share * (1 - cover[cell]!);
        }
      }
    }
  return cover;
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
