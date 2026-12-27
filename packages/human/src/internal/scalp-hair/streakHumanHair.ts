import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanHairAtlas } from "./IHumanHairAtlas";
import type { IHumanHairStrands } from "./IHumanHairStrands";
import { chartHumanHairCore } from "./chartHumanHairCore";
import { halveHumanHairTurn } from "./halveHumanHairTurn";

/**
 * Draw the streaks, the edge and the direction of a cut's hairs on the chart of its core.
 *
 * Every hair leaves its brightness and its way. The brightness
 * is then smeared four times along the way, so that it runs in streaks as long as hair
 * does. The coverage differs from column to column, so a threshold over it ends the core
 * in single hairs where it thins out. Texels without hair take the mean around them. The
 * light is that of the surface itself, which the hairs inside it do not darken.
 *
 * @reference [Humanoit](https://github.com/azakhary/humanoit): the streaks of its hair
 *   volume and the coverage of their columns
 *
 * @param strands Hair of the cut.
 * @param hairs Hairs that make the core.
 * @param centre Middle of the head, figure metres.
 * @param height Length of the chart down from the crown, metres.
 * @param surface Corners of the core on the chart, in shares of it. How much of it shows there,
 *   the share of the sky's light and how far the chart lies plain enough to give a direction.
 */
export function streakHumanHair(
  { points, positions }: IHumanHairStrands,
  hairs: readonly number[],
  centre: AutoMovieVector3Tuple,
  height: number,
  surface: Readonly<Record<"indices" | "open" | "plain" | "shown" | "uvs", ArrayLike<number>>>,
): Pick<IHumanHairAtlas, "flow" | "shade" | "size"> {
  const cells: number = SIZE * SIZE;
  const [sum, mass, cosines, sines]: Float32Array[] = Array.from(
    { length: 4 },
    (): Float32Array => new Float32Array(cells),
  );
  hairs.forEach((hair: number, order: number): void => {
    let before: readonly [number, number] = [0, 0];
    let tone: number = 0;
    for (let k: number = 0; k < points; ++k) {
      const at: number = 3 * (points * hair + k);
      const [x, y, z]: number[] = [0, 1, 2].map((axis: number): number => positions[at + axis]! - centre[axis]!);
      const now: readonly [number, number] = chartHumanHairCore(x!, y!, z!);
      if (k === 0)
        tone = 0.38 * AutoMovieGeometryMath.sin((z! + 0.31 * x!) * 760) + AutoMovieGeometryMath.sin(order * points * 3 * 115.31);
      else {
        const du: number = now[0] - before[0] - Math.round(now[0] - before[0]);
        const dv: number = (now[1] - before[1]) / height;
        const steps: number = Math.ceil(SIZE * Math.max(Math.abs(du), Math.abs(dv)));
        const [over, down]: readonly [number, number] = lay(x!, y!, z!, [0, 1, 2].map((
          axis: number,
        ): number =>
          positions[at + axis]! - positions[at - 3 + axis]!));
        const norm: number = over * over + down * down || 1;
        for (let step: number = 0; step < steps; ++step) {
          const t: number = step / steps;
          const u: number = (1 + before[0] + du * t) * SIZE;
          const v: number = Math.max(0, Math.min(SIZE - 1, (before[1] / height + dv * t) * SIZE));
          const column: number = Math.floor(u);
          const row: number = Math.min(SIZE - 2, Math.floor(v));
          for (let corner: number = 0; corner < 4; ++corner) {
            const to: number = (column + (corner & 1)) % SIZE + (row + (corner >> 1)) * SIZE;
            const weight: number = ((corner & 1) === 1 ? u - column : 1 + column - u) *
              (corner >> 1 === 1 ? v - row : 1 + row - v);
            sum![to]! += weight * tone;
            mass![to]! += weight;
            cosines![to]! += weight * (down * down - over * over) / norm;
            sines![to]! += weight * 2 * over * down / norm;
          }
        }
      }
      before = now;
    }
  });
  const [shown, light, plain]: Float32Array[] = Array.from(
    { length: 3 },
    (): Float32Array => new Float32Array(cells),
  );
  const area: Float32Array = new Float32Array(cells);
  for (let at: number = 0; at < surface.indices.length; at += 3) rasterize(at);
  // Independent tones add up by their root. Those of a rope are alike, and none is
  // stronger than the strongest hair.
  let tones: Float32Array = sum!.map((value: number, i: number): number =>
    Math.max(-LOUDEST, Math.min(LOUDEST, value / Math.sqrt(1 + mass![i]!))),
  );
  for (const field of [cosines!, sines!]) fill(field, mass!, SIZE);
  for (const field of [shown!, light!, plain!]) fill(field, area, SIZE);
  // The way on the chart, whose texels are not square.
  const turn: number = 2 * Math.PI * RADIUS / height;
  const [across, down]: Float64Array[] = [
    new Float64Array(cells),
    new Float64Array(cells),
  ];
  for (let i: number = 0; i < cells; ++i) {
    const [cosine, aside]: readonly [number, number] = halveHumanHairTurn(
      cosines![i]!,
      sines![i]!,
    );
    const along: number = turn * cosine;
    const norm: number = Math.sqrt(aside * aside + along * along);
    across![i] = aside / norm;
    down![i] = along / norm;
  }
  for (const step of [1, 2, 4, 6]) {
    const from: Float32Array = tones;
    const sample = (x: number, y: number): number => {
      const v: number = Math.max(0, Math.min(SIZE - 1, y));
      const [column, row]: number[] = [
        Math.floor(x),
        Math.min(SIZE - 2, Math.floor(v)),
      ];
      const [s, t]: number[] = [x - column!, v - row!];
      const a: number = (column! + SIZE) % SIZE;
      const b: number = (a + 1) % SIZE;
      return (from[row! * SIZE +
        a]! * (1 -
        s!) +
        from[row! * SIZE +
        b]! * s!) * (1 -
        t!) +
        (from[(row! +
          1) * SIZE +
          a]! * (1 -
          s!) +
          from[(row! +
          1) * SIZE +
          b]! * s!) * t!;
    };
    tones = from.map((value: number, i: number): number => {
      const [x, y]: readonly [number, number] = [i % SIZE, Math.floor(i / SIZE)];
      const [u, v]: readonly [number, number] = [step * across![i]!, step * down![i]!];
      return value / 2 + (sample(x - u, y - v) + sample(x + u, y + v)) / 4;
    });
  }
  const shade: Uint8Array = new Uint8Array(4 * cells);
  const flow: Uint8Array = new Uint8Array(4 * cells);
  tones.forEach((value: number, i: number): void => {
    const grey: number = Math.round(Math.max(0, Math.min(255, 227 + 27 * value)));
    const hash: number = AutoMovieGeometryMath.sin((i % SIZE) * 37.51 + 7.14) * 29339;
    const solid: number = shown![i]!;
    const broken: number = Math.max(121, Math.min(255, 121 + Math.floor(123 * (hash - Math.floor(hash))) + Math.floor((grey - 200) * 0.2)));
    // Keep random strand breakup at the fading hem, and close solid core interior cleanly without barcode slits.
    const cover: number = broken + (255 - broken) * Math.max(0, Math.min(1, (solid - 0.45) / 0.25));
    shade.fill(grey, 4 * i, 4 * i + 3);
    shade[4 * i + 3] = Math.round(cover * solid);
    const length: number = Math.sqrt(cosines![i]! * cosines![i]! + sines![i]! * sines![i]!);
    // A quarter turn leads to across the hair.
    const [along, aside]: readonly [number, number] = halveHumanHairTurn(cosines![i]!, sines![i]!, length);
    flow[4 * i] = Math.round(127.5 + 127.5 * along);
    flow[4 * i + 1] = Math.round(127.5 - 127.5 * aside);
    flow[4 * i + 2] = Math.round(255 * plain![i]! * Math.min(1, length));
    flow[4 * i + 3] = Math.round(255 * Math.min(1, light![i]!));
  });
  return { size: SIZE, shade, flow };

  /** Leave how much of the core shows on the texels whose middles a triangle covers. */
  function rasterize(at: number): void {
    const [a, b, c]: number[] = [
      surface.indices[at]!,
      surface.indices[at + 1]!,
      surface.indices[at + 2]!,
    ];
    const x: number[] = [a!, b!, c!].map(
      (i: number): number => surface.uvs[2 * i]! * SIZE - 0.5,
    );
    const y: number[] = [a!, b!, c!].map(
      (i: number): number => surface.uvs[2 * i + 1]! * SIZE - 0.5,
    );
    const twice: number = (x[1]! -
      x[0]!) * (y[2]! -
      y[0]!) -
      (x[2]! -
      x[0]!) * (y[1]! -
      y[0]!);
    if (twice === 0) return;
    for (
      let row: number = Math.max(0, Math.ceil(Math.min(...y)));
      row <= Math.min(SIZE - 1, Math.max(...y));
      ++row
    )
      for (
        let column: number = Math.ceil(Math.min(...x));
        column <= Math.max(...x);
        ++column
      ) {
        const s: number = ((column -
          x[0]!) * (y[2]! -
          y[0]!) -
          (x[2]! -
          x[0]!) * (row -
          y[0]!)) /
          twice;
        const t: number = ((x[1]! -
          x[0]!) * (row -
          y[0]!) -
          (column -
          x[0]!) * (y[1]! -
          y[0]!)) /
          twice;
        if (s < 0 || t < 0 || s + t > 1) continue;
        const to: number = SIZE * row + (column + SIZE) % SIZE;
        area[to]! += 1;
        for (
          const [field, values] of
          [[shown!, surface.shown], [light!, surface.open], [plain!, surface.plain]] as const
        )
          field[to]! +=
            (1 -
            s -
            t) * values[a!]! + s * values[b!]! + t * values[c!]!;
      }
  }
}

/** A step along a hair on the chart's own axes, metres around the head and down from the crown. */
function lay(
  x: number,
  y: number,
  z: number,
  step: readonly number[],
): readonly [number, number] {
  const aside: number = Math.sqrt(x * x + z * z) || 1;
  const over: number = (x * step[2]! - z * step[0]!) / aside;
  if (y <= 0) return [over, -step[1]!];
  const outward: number = (x * step[0]! + z * step[2]!) / aside;
  return [
    over,
    (outward * y - step[1]! * aside) / Math.sqrt(aside * aside + y * y),
  ];
}

/**
 * Turn sums into means, and give a texel without weight the mean of the nearest square
 * around it that has some.
 */
function fill(field: Float32Array, weights: Float32Array, size: number): void {
  if (size > 1) {
    const half: number = size / 2;
    const [sums, masses]: Float32Array[] = [
      new Float32Array(half * half),
      new Float32Array(half * half),
    ];
    field.forEach((value: number, i: number): void => {
      const to: number = half * (Math.floor(i / size) >> 1) + ((i % size) >> 1);
      sums![to]! += value;
      masses![to]! += weights[i]!;
    });
    fill(sums!, masses!, half);
    field.forEach((value: number, i: number): void => {
      field[i] = weights[i]! > 0 ? value / weights[i]! : sums![half * (Math.floor(i / size) >> 1) + ((i % size) >> 1)]!;
    });
  } else field[0]! /= weights[0]! || 1;
}

/** Edge of the pictures, texels. */
const SIZE: number = 512;

/** Greatest brightness that one hair leaves. */
const LOUDEST: number = 1.38;

/** Radius at which a turn of the chart is measured, that of a head's sides, metres. */
const RADIUS: number = 0.09;
