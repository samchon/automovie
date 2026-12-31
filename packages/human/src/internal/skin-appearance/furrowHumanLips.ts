import {
  AutoMovieGeometryMath,
  AutoMovieGeometryUnitStepOperations,
} from "@automovie/geometry";

import type { IHumanLipRelief } from "./IHumanLipRelief";
import { noiseHumanIris } from "./noiseHumanIris";
import { streamHumanPattern } from "./streamHumanPattern";

/**
 * Trace the furrows of both lips over a chart of the resting mouth.
 *
 * Each furrow runs from the seam toward the border as one line that wanders a little.
 * Those of the upper lip spread away from the middle, and those of the lower stand
 * straighter. More than half of them fork, and short fine ones lie between. The tissue
 * that a furrow pushes aside stands as a low shoulder on both sides and catches the
 * light. Ridges are a little pale and dry, and the recesses keep the deeper colour of
 * the lip. That is pigment: the shade of a furrow is left to the light. Soft patches, a
 * fine grain and few dry flakes break the lines up. The furrows run out toward the smooth
 * wet seam and toward the border.
 *
 * @reference [Humanoit](https://github.com/azakhary/humanoit): the traced furrows of the lips, their surface and their colour, ported without its moist beads and the noise of single texels
 *
 * @param seed Pattern, an unsigned 32-bit integer.
 */
export function furrowHumanLips(seed: number): IHumanLipRelief {
  const rand: () => number = streamHumanPattern(73459 + seed);
  const field: Float32Array = new Float32Array(WIDTH * 2 * HALF);
  const trace = (
    upper: boolean, x: number, begin: number, end: number, bend: number, span: number, depth: number,
  ): void => {
    const phase: number = 2 * Math.PI * rand();
    const rate: number = 4 + 6 * rand();
    for (let y: number = Math.ceil(begin); y < end; ++y) {
      const t: number = (y - begin) / (end - begin);
      const envelope: number = AutoMovieGeometryUnitStepOperations.smoothstepBetween(0, 0.24, t) *
        (1 -
        AutoMovieGeometryUnitStepOperations.smoothstepBetween(0.58, 1, t));
      const drift: number = AutoMovieGeometryMath.sin(phase + t * rate);
      const centre: number = x +
        bend * t +
        0.85 * drift +
        0.22 * AutoMovieGeometryMath.sin(phase + 15 * t);
      const radius: number = span * (0.71 + 0.29 * envelope + 0.11 * drift);
      const strength: number = envelope *
        depth *
        (1 +
        0.17 * AutoMovieGeometryMath.cos(phase + 19 * t));
      const row: number = WIDTH * (upper ? HALF - 1 - y : HALF + y);
      for (
        let i: number = Math.max(0, Math.ceil(centre - 5 * radius));
        i < WIDTH && i <= centre + 5 * radius;
        ++i
      ) {
        const away: number = (i - centre) / radius;
        // The shoulders are twice as wide as the furrow, so its bell is the fourth power of theirs.
        const shoulder: number = AutoMovieGeometryMath.exp(-away * away / 4);
        const square: number = shoulder * shoulder;
        field[row +
          i]! +=
          (strength /
          127) * (0.5 * shoulder -
          square * square);
      }
    }
  };
  for (const upper of [true, false]) {
    for (let x: number = 12; x < WIDTH - 12; x += 6 + 8 * rand()) {
      const side: number = (2 * x) / WIDTH - 1;
      const start: number = 18 * rand();
      const end: number = HALF * (0.68 + 0.32 * rand());
      const bend: number = side * (upper ? 39 : -12) + 7 * (rand() - 0.5);
      const depth: number = (40 + 111 * rand()) * (upper ? 1.12 : 1);
      trace(upper, x, start, end, bend, 2.1 + 2.6 * rand(), depth);
      if (rand() >= 0.63) continue;
      const split: number = 0.18 + 0.36 * rand();
      const fork: number = bend * (1 -
        split) +
        (rand() < 0.5 ? -1 : 1) * (4 +
        10 * rand());
      trace(
        upper,
        x + split * bend,
        start + (end - start) * split,
        end,
        fork,
        1.4 + rand(),
        depth * 0.34,
      );
    }
    for (let n: number = 0; n < 105; ++n) {
      const start: number = 0.72 * HALF * rand();
      trace(
        upper,
        WIDTH * rand(),
        start,
        Math.min(HALF, start + 15 + 49 * rand()),
        15 * (rand() - 0.5),
        1.2 + 0.9 * rand(),
        9 + 16 * rand(),
      );
    }
  }
  return (
    across: number,
    place: number,
  ): readonly [height: number, pigment: number] => {
    const x: number = across * WIDTH;
    const h: number = Math.abs(place) * HALF;
    // The seam, the border and the corners stay level.
    const fade: number = AutoMovieGeometryUnitStepOperations.smoothstepBetween(0, 12, Math.min(h, HALF - h)) *
      AutoMovieGeometryUnitStepOperations.smoothstepBetween(0, 52, Math.min(x, WIDTH - x));
    if (fade === 0) return LEVEL;
    const away: number = Math.abs(place);
    const core: number = AutoMovieGeometryUnitStepOperations.smoothstepBetween(0.025, 0.19, away) *
      AutoMovieGeometryUnitStepOperations.smoothstepBetween(0, 0.3, 1 - away);
    const y: number = place > 0 ? HALF - h : HALF + h;
    const wave = (sx: number, sy: number, stage: number): number => 2 * noiseHumanIris(x / sx, y / sy, seed + stage) -
      1;
    const bent: number = Math.max(
      0,
      Math.min(WIDTH - 1.001, x + 3.7 * wave(18, 32, 1) + 1.1 * wave(5, 11, 2)),
    );
    const at: number = Math.floor(bent);
    const row: number = Math.min(HALF - 1.001, Math.max(0, h - 0.5));
    const near: number = Math.floor(row);
    const line = (r: number): number => {
      const start: number = WIDTH * (place > 0 ? HALF - 1 - r : HALF + r) + at;
      return field[start]! + (bent - at) * (field[start + 1]! - field[start]!);
    };
    const roll: number = Math.max(
      -1,
      Math.min(1, line(near) + (row - near) * (line(near + 1) - line(near))),
    );
    const group: number = wave(10, 8, 4);
    const fine: number = wave(3, 4, 5);
    const flake: number = AutoMovieGeometryUnitStepOperations.smoothstepBetween(0.47, 0.94, 0.48 * group + 0.63 * fine + 0.23 * wave(7, 39, 6)) *
      AutoMovieGeometryUnitStepOperations.smoothstepBetween(21, 60, h);
    return [
      fade * core * DEPTH * Math.max(-1, Math.min(1, 1.34 * roll + 0.048 * fine + 0.058 * group + 0.22 * flake)),
      fade * AutoMovieGeometryUnitStepOperations.smoothstepBetween(0, 0.14, 1 - away) * PIGMENT *
        (0.14 * wave(32, 24, 3) + 0.12 * group + 0.075 * fine - 0.28 * roll + 0.31 * Math.max(0, -roll) - 0.24 * flake),
    ];
  };
}

/** Columns of the chart across the mouth, a tenth of a millimetre each on a mouth of 51 mm. */
const WIDTH: number = 512;

/** Rows of the chart from the seam to either border. */
const HALF: number = 128;

/** Derived: depth of a whole furrow at the source's own relief of the lips, 0.3 of its range, metres. */
const DEPTH: number = 0.000061;

/** Derived: share of the pigment that is laid on. The source keeps it in bytes about their middle, so half of it remains. */
const PIGMENT: number = 0.5;

const LEVEL: readonly [number, number] = [0, 0];
