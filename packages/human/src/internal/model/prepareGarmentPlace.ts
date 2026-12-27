import type { IAutoMovieGarmentCoverage } from "@automovie/interface";

/**
 * Tell in binary64 whether a cloth triangle covers nothing or all of a skin face.
 *
 * The normal of the face, a height over it, the side of an edge and the weight of a corner are
 * sums of products of two, three and four differences of coordinates. With `A` the largest
 * difference within the face, `E` within the cloth and `D` between both, their terms sum up to at
 * most `2A²`, `6A²D` and `12A²ED`, and each has fewer than twenty roundings of 2^-53 behind it. So
 * they err by less than 2^-44 of `A²`, `A²D` and `A²ED`. A value nearer to its limit than
 * that is unsure, and so is every size whose products could run out of the range of binary64.
 *
 * @returns "none" beside the face or out of its standoff, "all" over the whole face within it,
 *   and "unsure" where only a cut can tell.
 */
export function prepareGarmentPlace(
  skin: readonly number[],
  { minimum, maximum }: IAutoMovieGarmentCoverage["standoff"],
): (cloth: readonly number[]) => "none" | "all" | "unsure" {
  const [ax, ay, az, bx, by, bz, cx, cy, cz] = skin as Face;
  const [ux, uy, uz]: [number, number, number] = [bx - ax, by - ay, bz - az];
  const [vx, vy, vz]: [number, number, number] = [cx - ax, cy - ay, cz - az];
  const nx: number = uy * vz - uz * vy;
  const ny: number = uz * vx - ux * vz;
  const nz: number = ux * vy - uy * vx;
  const size: number = Math.max(
    Math.abs(ux),
    Math.abs(uy),
    Math.abs(uz),
    Math.abs(vx),
    Math.abs(vy),
    Math.abs(vz),
  );
  const square: number = size * size;
  const length: number = Math.sqrt(nx * nx + ny * ny + nz * nz);
  // The standoff as heights over the unnormalized normal, on both sides of their rounding.
  const [short, long]: [number, number] = [
    length - ROUNDING * square,
    length + ROUNDING * square,
  ];
  const [low, lowest]: [number, number] = [
    minimum * long * (1 + ROUNDING),
    minimum * short * (1 - ROUNDING),
  ];
  const [high, highest]: [number, number] = [
    maximum * short * (1 - ROUNDING),
    maximum * long * (1 + ROUNDING),
  ];

  return (cloth) => {
    let below: number = 0;
    let above: number = 0;
    let whole: boolean = true;
    for (let i: number = 0; i < 9; i += 3) {
      const [px, py, pz]: [number, number, number] = [
        cloth[i]!,
        cloth[i + 1]!,
        cloth[i + 2]!,
      ];
      const [j, k]: [number, number] = [(i + 3) % 9, (i + 6) % 9];
      const [ex, ey, ez]: [number, number, number] = [
        cloth[j]! - px,
        cloth[j + 1]! - py,
        cloth[j + 2]! - pz,
      ];
      const [fx, fy, fz]: [number, number, number] = [
        cloth[k]! - px,
        cloth[k + 1]! - py,
        cloth[k + 2]! - pz,
      ];
      const [gx, gy, gz]: [number, number, number] = [
        ax - px,
        ay - py,
        az - pz,
      ];
      const [hx, hy, hz]: [number, number, number] = [
        bx - px,
        by - py,
        bz - pz,
      ];
      const [kx, ky, kz]: [number, number, number] = [
        cx - px,
        cy - py,
        cz - pz,
      ];
      const edge: number = Math.max(
        Math.abs(ex),
        Math.abs(ey),
        Math.abs(ez),
        Math.abs(fx),
        Math.abs(fy),
        Math.abs(fz),
      );
      const away: number = Math.max(
        Math.abs(gx),
        Math.abs(gy),
        Math.abs(gz),
        Math.abs(hx),
        Math.abs(hy),
        Math.abs(hz),
        Math.abs(kx),
        Math.abs(ky),
        Math.abs(kz),
      );
      const resolved: boolean = square > LEAST && square * edge > LEAST && square * edge * edge > LEAST &&
        square * edge * away > LEAST && square * edge * (edge + away) < MOST;
      if (!resolved) return "unsure";

      const height: number = -(nx * gx + ny * gy + nz * gz);
      const slack: number = ROUNDING * square * away;
      if (height + slack < lowest) ++below;
      else if (height - slack > highest) ++above;
      whole = whole && height - slack > low && height + slack < high;

      // The way into the cloth across this edge, within the plane of the face.
      const ix: number = ny * ez - nz * ey;
      const iy: number = nz * ex - nx * ez;
      const iz: number = nx * ey - ny * ex;
      const third: number = ix * fx + iy * fy + iz * fz;
      const error: number = ROUNDING * square * edge * edge;
      const side: 1 | -1 | 0 = third > error ? 1 : third < -error ? -1 : 0;
      if (!side) return "unsure";
      const over: number = ROUNDING * square * edge * away;
      const [first, second, last]: [number, number, number] = [
        side * (ix * gx + iy * gy + iz * gz),
        side * (ix * hx + iy * hy + iz * hz),
        side * (ix * kx + iy * ky + iz * kz),
      ];
      if (first < -over && second < -over && last < -over) return "none";
      whole = whole && first > over && second > over && last > over;
    }
    if (below === 3 || above === 3) return "none";
    return whole ? "all" : "unsure";
  };
}

type Face = readonly [number, number, number, number, number, number, number, number, number];

/** 2^-44, as the bound of the values above. */
const ROUNDING: number = 1 / 17_592_186_044_416;

/** Sizes between which no product of the values above underflows or overflows. */
const LEAST: number = 1e-200;
const MOST: number = 1e200;
