import {
  AutoMovieGeometryMath,
  AutoMovieGeometryUnitStepOperations as U,
} from "@automovie/geometry";

/**
 * Grow the vessels of the white of an eye over an image centred on its iris.
 *
 * Each starts beside the equator and wanders toward the iris. It splits twice into thinner
 * ones on its way and fades out.
 *
 * @reference [Humanoit](https://github.com/azakhary/humanoit): the tributaries of its sclera, ported
 *
 * @param size Image edge, pixels.
 * @param pixel Edge of a pixel, millimetres of the source's eye.
 * @param trunks Vessels that start around the globe.
 * @param random Draws between zero and one.
 * @returns Strength of the vessels, zero to one, one per pixel.
 */
export function growHumanVessels(
  size: number,
  pixel: number,
  trunks: number,
  random: () => number,
): Float32Array {
  const field: Float32Array = new Float32Array(size * size);
  const grow = (
    x: number,
    y: number,
    angle: number,
    width: number,
    length: number,
    level: number,
  ): void => {
    let next: number = 0.32 + 0.95 * random();
    let bearing: number = angle;
    let turn: number = 0;
    const phase: number = 2 * Math.PI * random();
    for (let d: number = 0; d < length; d += STEP) {
      const square: number = x * x + y * y;
      if (square < 23 || square > 18 * 18) break;
      const taper: number = U.smoothstepBetween(0, 0.55, 1 - d / length);
      const radius: number = (FINEST + width * (0.24 + 0.58 * taper)) / pixel;
      const gain: number = taper *
        Math.min(1, 25 * width) *
        (level === 2 ? U.smoothstepBetween(0, 2.5, d) : 1);
      const u: number = x / pixel + size / 2;
      const v: number = y / pixel + size / 2;
      const span: number = Math.ceil(1.65 * radius);
      for (
        let j: number = Math.max(0, Math.floor(v) - span);
        j <= Math.min(size - 1, v + span);
        ++j
      )
        for (
          let i: number = Math.max(0, Math.floor(u) - span);
          i <= Math.min(size - 1, u + span);
          ++i
        ) {
          const dx: number = i - u;
          const dy: number = j - v;
          const q: number = (dx * dx + dy * dy) / (radius * radius);
          field[size * j +
            i] =
            Math.max(field[size * j + i]!, gain / (1 + q * (1 + 0.6 * q)));
        }
      turn = 0.72 * turn + 0.28 * (random() - 0.5);
      bearing +=
        turn + 0.063 * (angle -
        bearing) + 0.048 * AutoMovieGeometryMath.sin(9 * d + phase);
      x += STEP * AutoMovieGeometryMath.cos(bearing);
      y += STEP * AutoMovieGeometryMath.sin(bearing);
      if (level > 0 && d > next && length - d > 1) {
        const side: number = (random() < 0.5 ? 1 : -1) * (0.4 + 0.9 * random());
        grow(
          x,
          y,
          bearing + side,
          0.67 * width,
          (length - d) * (0.4 + 0.55 * random()),
          level - 1,
        );
        next = d + 0.46 + 1.45 * random();
      }
    }
  };
  for (let i: number = 0; i < trunks; ++i) {
    const a: number = 2 * Math.PI * (i + random()) / trunks;
    const r: number = 10.1 + 4 * random();
    grow(
      r * AutoMovieGeometryMath.cos(a),
      r * AutoMovieGeometryMath.sin(a),
      a + Math.PI + 0.75 * (random() - 0.5),
      0.013 + 0.042 * random(),
      5.4 + 4.5 * random(),
      2,
    );
  }
  return field;
}

/** Way between two dabs of a vessel, millimetres. */
const STEP: number = 0.045;

/** What a pixel of the source adds to the radius of a vessel, millimetres. */
const FINEST: number = 6.04 / 0.165 / 1024;
