import {
  AutoMovieGeometryMath,
  AutoMovieGeometryUnitStepOperations as U,
} from "@automovie/geometry";

import type { IHumanEyePattern } from "./IHumanEyePattern";
import { decodeHumanSrgb } from "./decodeHumanSrgb";
import { growHumanVessels } from "./growHumanVessels";
import { streamHumanPattern } from "./streamHumanPattern";

/**
 * Tint the white of an eye by its tissue, over an image centred on its iris.
 *
 * Fine capillaries lie over slower variations of the pigment. The white reddens away from
 * the iris toward the corners of the eye. Vessels show under the tissue, stronger and
 * weaker along their way, and not as solid lines.
 *
 * @reference [Humanoit](https://github.com/azakhary/humanoit): the base layer of its sclera, ported.
 *   It writes sRGB bytes around the white 190, 190, 186, and here they are factors over it
 *
 * @param size Image edge, pixels.
 * @param scale Iris radii per pixel.
 * @param seed Pattern of the person.
 * @param pattern Number of vessels of this eye and its redness, which scales all that is blood.
 * @returns Three linear factors over the white of an eye per pixel.
 */
export function tintHumanSclera(
  size: number,
  scale: number,
  seed: number,
  { vessels: trunks, redness }: Pick<IHumanEyePattern, "redness" | "vessels">,
): Float32Array {
  const pixel: number = LIMBUS * scale;
  const random: () => number = streamHumanPattern(seed);
  const vessels: Float32Array = growHumanVessels(size, pixel, trunks, random);
  const tissue: INoise = weave(random, [
    [12, 0.53],
    [25, 0.29],
    [61, 0.15],
    [133, 0.09],
  ]);
  const web: INoise = weave(random, [
    [53, 0.56],
    [96, 0.32],
    [159, 0.22],
  ]);
  const fine: INoise = weave(random, [
    [44, 0.26],
    [115, 0.19],
    [220, 0.12],
  ]);
  const out: Float32Array = new Float32Array(3 * size * size);
  for (let y: number = 0, at: number = 0; y < size; ++y)
    for (let x: number = 0; x < size; ++x, ++at) {
      const px: number = pixel * (x + 0.5 - size / 2);
      const py: number = pixel * (y + 0.5 - size / 2);
      const radius: number = AutoMovieGeometryMath.hypot(px, py);
      const [u, v]: readonly [number, number] = [
        px / TILE + 0.5,
        py / TILE + 0.5,
      ];
      const shade: number = tissue(u, v);
      const capillary: number = web(u, v) + fine(4 * u, 4 * v);
      const d: number = radius + 1.25 * shade;
      const depth: number = redness * (0.36 * U.smoothstepBetween(5.7, 13, d) +
        0.64 * U.smoothstepBetween(10.4, 14.7, d));
      const network: number = 1 -
        U.smoothstepBetween(0, 0.32, Math.abs(capillary));
      const variation: number = 6 * shade + 4 * capillary;
      const vessel: number = redness * U.smoothstepBetween(4.8, 7.2, radius) * vessels[at]! *
        Math.max(0, 0.88 + 0.66 * shade + 0.55 * capillary);
      const blush: number = 8 * redness * network + 33 * vessel + 12 * shade;
      const bytes: readonly [number, number, number] =
        [
          variation + 6 * depth + 2 * vessel,
          variation - 45 * depth - blush,
          variation - 50 * depth - blush,
        ];
      for (let c: number = 0; c < 3; ++c)
        out[3 * at +
          c] =
          decodeHumanSrgb(AutoMovieGeometryMath.clamp(WHITE[c]! + bytes[c]!, 0, 255) / 255) /
            decodeHumanSrgb(WHITE[c]! / 255);
    }
  return out;
}

/** Noise over a tile of one unit that repeats. */
type INoise = (u: number, v: number) => number;

/** Add lattices of random values, each with its number of cells and its strength. */
function weave(
  random: () => number,
  grids: readonly (readonly [cells: number, gain: number])[],
): INoise {
  const lattices: readonly Float32Array[] = grids.map(
    ([cells, gain]): Float32Array =>
      Float32Array.from(
        { length: cells * cells },
        (): number => (random() - 0.5) * 2 * gain,
      ),
  );
  return (u: number, v: number): number => {
    let sum: number = 0;
    for (let g: number = 0; g < grids.length; ++g) {
      const cells: number = grids[g]![0];
      const lattice: Float32Array = lattices[g]!;
      const x: number = cells * (u - Math.floor(u));
      const y: number = cells * (v - Math.floor(v));
      const [i, j]: readonly [number, number] = [
        Math.min(cells - 1, Math.floor(x)),
        Math.min(cells - 1, Math.floor(y)),
      ];
      const s: number = U.smoothstepBetween(0, 1, x - i);
      const t: number = U.smoothstepBetween(0, 1, y - j);
      const [low, high]: readonly [number, number] = [
        cells * j,
        cells * ((j + 1) % cells),
      ];
      const next: number = (i + 1) % cells;
      sum += (1 -
        t) * ((1 -
        s) * lattice[low +
        i]! +
        s * lattice[low +
        next]!) +
        t * ((1 - s) * lattice[high + i]! + s * lattice[high + next]!);
    }
    return sum;
  };
}

/** Radius of the iris that the lengths of the source belong to, millimetres. */
const LIMBUS: number = 6.04;

/** Edge of the source's image, millimetres of its eye. */
const TILE: number = 6.04 / 0.165;

/** White of the source under its tissue, sRGB bytes. */
const WHITE: readonly [number, number, number] = [190, 190, 186];
