import { AutoMovieGeometryMath } from "@automovie/geometry";

import type { IHumanSkinHeadroom } from "./IHumanSkinHeadroom";
import { decodeHumanSrgb } from "./decodeHumanSrgb";

/**
 * Raise the base under a multiplying image far enough for marks that lighten the
 * skin.
 *
 * At every vertex the base rises by `clamp(1 / colour, 1, lift)`, since no colour
 * passes white, and the image divides by the raised colour over the skin's own,
 * both as the drawn surface interpolates them. Where the whole rise
 * fits, one byte of the image stands for untouched skin, and the rise is rounded
 * up to that byte's inverse so that such skin keeps its colour exactly.
 *
 * @param base Material base.
 * @param factors Vertex colours over the base, three per vertex.
 * @param corners Triangle vertex indices.
 * @param lift Largest ratio of the marks per channel, at least one.
 * @param wall Colour and triangles of the surface that carries one colour of its
 *   own, or null.
 * @returns The new base, vertex colours, wall colour and the room for the image.
 */
export function liftHumanSkinTone(
  base: readonly [number, number, number],
  factors: Float32Array,
  corners: ArrayLike<number>,
  lift: readonly [number, number, number],
  wall: { readonly color: readonly number[]; readonly triangles: Uint8Array } | null,
): {
  readonly base: [number, number, number];
  readonly factors: Float32Array;
  readonly wall: readonly number[] | null;
  readonly headroom: IHumanSkinHeadroom;
} {
  const full: [number, number, number] = [
    snap(lift[0]),
    snap(lift[1]),
    snap(lift[2]),
  ];
  const own: Float32Array = new Float32Array(factors.length);
  const risen: Float32Array = new Float32Array(factors.length);
  const raised: Float32Array = new Float32Array(factors.length);
  const most: [number, number, number] = [0, 0, 0];
  for (let i: number = 0; i < factors.length; ++i) {
    const c: number = i % 3;
    const color: number = base[c]! * factors[i]!;
    own[i] = color;
    risen[i] = color * room(color, full[c]!);
    raised[i] = risen[i]!;
    most[c] = Math.max(most[c]!, raised[i]!);
  }
  const wallRise: number[] | null = wall === null
    ? null
    : wall.color.map((color: number, c: number): number =>
        room(color, full[c]!),
      );
  const lifted: number[] | null = wallRise === null
    ? null
    : wallRise.map(
        (value: number, c: number): number => value * wall!.color[c]!,
      );
  for (let c: number = 0; c < 3; ++c) {
    most[c] = Math.min(1, Math.max(most[c]!, lifted?.[c] ?? 0));
    for (let i: number = c; i < raised.length; i += 3)
      raised[i] = Math.min(1, raised[i]! / most[c]!);
  }
  return {
    base: most,
    factors: raised,
    wall: lifted,
    headroom: {
      full,
      read(triangle, weights, out): void {
        if (wall !== null && wall.triangles[triangle] === 1) {
          for (let c: number = 0; c < 3; ++c) out[c] = wallRise![c]!;
          return;
        }
        for (let c: number = 0; c < 3; ++c) {
          let high: number = 0;
          let low: number = 0;
          for (let k: number = 0; k < 3; ++k) {
            const at: number = 3 * corners[3 * triangle + k]! + c;
            // A gutter texel repeats the edge.
            const weight: number = Math.max(0, weights[k]!);
            high += weight * risen[at]!;
            low += weight * own[at]!;
          }
          out[c] = Math.max(1, Math.min(full[c]!, high / low));
        }
      },
    },
  };
}

/** Rise that a colour takes before it reaches white. */
function room(color: number, full: number): number {
  return color * full <= 1 ? full : Math.max(1, 1 / color);
}

/** The next rise whose inverse is one byte of an sRGB image. */
function snap(lift: number): number {
  const linear: number = 1 / lift;
  const encoded: number = linear <= 0.0031308
    ? 12.92 * linear
    : 1.055 * AutoMovieGeometryMath.pow(linear, 1 / 2.4) - 0.055;
  // The rounding error of the transfer must not cost a whole byte at one, and a
  // stacked lift cannot drop below the smallest non-zero sRGB byte.
  const byte: number = Math.max(1, Math.floor(255 * encoded + 1e-6)) / 255;
  return 1 / decodeHumanSrgb(byte);
}
