import { AutoMovieGeometryCurveMath64, AutoMovieGeometryRandom } from "@automovie/geometry";
import type { AutoMovieVector3Tuple, IAutoMovieCurveMath64 } from "@automovie/interface";
import { HUMAN_WRINKLE_ZONE } from "./HUMAN_WRINKLE_ZONE";
import type { IHumanFaceLandmarks } from "./IHumanFaceLandmarks";
import type { IHumanWrinkleCurve } from "./IHumanWrinkleCurve";
import { noiseHumanWrinkle } from "./noiseHumanWrinkle";
import { smoothHumanRelief } from "./smoothHumanRelief";

/**
 * Lay out every wrinkle of one face from its landmarks and a seed.
 *
 * Port of `BuildCurves`, `BuildSide`, `Line` and `BrowHeight` of
 * `UMAWrinkleProceduralGenerator` from UMA (`umasteeringgroup/UMA` at
 * `ec4f46de402122ff0f99d7c590dcf7082ccda016`,
 * `UMA/Core/Editor/Scripts/Wrinkles/UMAWrinkleProceduralGenerator.cs`, MIT
 * License, text below), with its counts, depths, widths and ranges.
 *
 * Differences from the original:
 *
 * - `System.Random` streams are Philox counters under the same seed tree, so
 *   individual lines differ from a UMA bake while their ranges agree.
 * - A curve is a Hermite span of the engine through two markers and their
 *   tangents. Each has the shape of the original's quadratic.
 * - The flush channel is left out. It drives blood colour in an expression,
 *   which this relief does not.
 *
 * @param face Landmarks on the unwrapped face.
 * @param seed Unsigned 32-bit seed.
 */
export function layHumanWrinkleCurves(
  face: IHumanFaceLandmarks,
  seed: number,
): IHumanWrinkleCurve[] {
  const curves: IHumanWrinkleCurve[] = [];
  const root: IStream = stream(seed);
  const seedRight: number = root.next();
  const seedLeft: number = root.next();
  const seedMid: number = root.next();

  function add(line: ILine, zone: number, shape: IShape): void {
    const points: Float64Array = Float64Array.from(line.points.flat());
    const along: Float64Array = new Float64Array(line.points.length);
    const low: [number, number] = [Infinity, Infinity];
    const high: [number, number] = [-Infinity, -Infinity];
    const bulge: number = shape.bulge ?? 0;
    const bulgeOffset: number = shape.bulgeOffset ?? 0;
    const bulgeWidth: number = shape.bulgeWidth ?? 1;
    const reach: number = Math.max(
      shape.width * shape.shoulder * 2.6,
      bulge > 0 ? Math.abs(bulgeOffset) + bulgeWidth * 2.6 : 0,
    ) + 0.5;
    line.points.forEach((point: IPoint, i: number): void => {
      if (i > 0)
        along[i] = along[i - 1]! + distance(point, line.points[i - 1]!);
      for (let k: 0 | 1 = 0; k < 2; k = (k + 1) as 0 | 1) {
        low[k] = Math.min(low[k], point[k] - reach);
        high[k] = Math.max(high[k], point[k] + reach);
      }
    });
    curves.push({
      points, along, length: along[along.length - 1]!,
      depth: shape.depth, width: shape.width, shoulder: shape.shoulder,
      // Without a stated roll the shoulders keep the valley's volume.
      roll: shape.roll ?? 1 / shape.shoulder,
      bulge, bulgeOffset, bulgeWidth, bulgeSide: shape.bulgeSide ?? 1,
      taper: shape.taper ?? [4, 4], wander: shape.wander ?? 0.35, breaks: shape.breaks ?? 0,
      seed: line.seed, zone, pairZone: shape.pairZone ?? 0, reach, low, high,
    });
  }

  layForehead();
  layGlabella();
  layNoseRoot();
  laySide(stream(seedRight), 1);
  laySide(stream(seedLeft), -1);
  layLips();
  layChin();
  return curves;

  // Full-width lines arch over each brow and dip at the centre. One curve
  // crosses the midline, and each side draws its own extent and height.
  function layForehead(): void {
    const r: IStream = stream(seedMid);
    const centre: IStream = stream(seedMid ^ 0x7a3);
    const top: number = face.foreheadTop - 6;
    let k: number = 0;
    for (let y: number = face.browPeak[1] - 4; y < top; ++k) {
      const arch: number = Math.max(1.5, 6 - k * 1.3);
      const middle: number = centre.range(-1.2, 1.2);
      const points: IPoint[] = [];
      let depth: number = 0;
      let width: number = 0;
      let breaks: number = 0;
      for (const side of [-1, 1]) {
        const own: IStream = stream(r.next());
        const outer: number = own.range(48, 64);
        const offset: number = own.range(-1.2, 1.2);
        const half: IPoint[] = [];
        for (let s: number = side < 0 ? 0 : 2; s <= outer; s += 2) {
          const g: number = Math.exp(-(((s - face.browPeak[0]) / 19) ** 2));
          half.push([
            s * side,
            y + middle + (offset - middle) * smoothHumanRelief(3, 16, s) + arch * g -
              0.0006 * s * s * k * 0.5,
          ]);
        }
        if (side < 0) half.reverse();
        points.push(...half);
        depth += own.range(0.75, 0.95) * (k === 0 ? 0.8 : 1) * 0.5;
        width += own.range(1.2, 1.5) * 0.5;
        breaks += own.range(0, 0.18) * 0.5;
        if (side > 0)
          add(wobble(own, points, 0.6, 12), HUMAN_WRINKLE_ZONE.foreheadRight, {
            depth, width, shoulder: 3.6, roll: 0.4, taper: [10, 10], wander: 0.4, breaks,
            pairZone: HUMAN_WRINKLE_ZONE.foreheadLeft,
          });
        // A finer line runs between this one and the next.
        const fine: IPoint[] = [];
        const from: number = own.range(4, 16);
        const to: number = own.range(36, 56);
        const rise: number = own.range(3.8, 5.2);
        for (let s: number = from; s <= to; s += 2)
          fine.push([
            s * side,
            y + offset + rise + (arch - 0.4) * Math.exp(-(((s - face.browPeak[0]) / 21) ** 2)),
          ]);
        if (side < 0) fine.reverse();
        if (y + rise < top)
          add(
            wobble(own, fine, 0.5, 6),
            side > 0 ? HUMAN_WRINKLE_ZONE.foreheadRight : HUMAN_WRINKLE_ZONE.foreheadLeft,
            {
              depth: own.range(0.12, 0.18), width: 0.45, shoulder: 2.6, taper: [5, 5],
              wander: 0.5, breaks: own.range(0.12, 0.28),
            },
          );
      }
      y += r.range(7.4, 9.2);
    }
  }

  // Two deep vertical lines lean outward at the top, with shorter ones and the
  // corrugator folds beside them.
  function layGlabella(): void {
    const r: IStream = stream(seedMid ^ 0x51);
    const bottom: number = face.noseRoot[1] + 11;
    const top: number = face.noseRoot[1] + 33;
    for (const side of [-1, 1]) {
      const x0: number = r.range(5.5, 7);
      const x1: number = x0 + r.range(1.5, 3);
      const y0: number = bottom + r.range(0, 2);
      const y1: number = top - r.range(0, 3);
      add(
        wobble(
          r,
          hermite(
            [x0 * side, y0],
            [x1 * side, y1],
            [1.2 * side, bottom + top - 2 * y0],
            [(2 * (x1 - x0) - 1.2) * side, 2 * y1 - bottom - top],
          ),
          0.25,
          5,
        ),
        HUMAN_WRINKLE_ZONE.glabella,
        {
          depth: r.range(1.4, 1.7),
          width: r.range(1.3, 1.5),
          shoulder: 3.5,
          roll: 0.35,
          taper: [4, 5],
          wander: 0.3,
        },
      );
      const x2: number = x0 + r.range(5.5, 7.5);
      add(
        wobble(
          r,
          hermite(
            [x2 * side, bottom + 4],
            [(x2 + 2.5) * side, top - 4],
            [1.6 * side, 8],
            [3.4 * side, 2 * (top - bottom) - 24],
          ),
          0.3,
          4,
        ),
        HUMAN_WRINKLE_ZONE.glabella,
        {
          depth: r.range(0.5, 0.7),
          width: 0.8,
          shoulder: 2.8,
          taper: [3.5, 3.5],
          breaks: 0.2,
        },
      );
      for (let k: number = 0; k < 2; ++k) {
        const lift: number = k * r.range(3, 4);
        add(
          wobble(
            r,
            hermite(
              [(x0 + 5.5 + k * 1.5) * side, top - 10 + lift],
              [(x0 + 15.5) * side, top - 5 + lift],
              [9 * side, 11],
              [(11 - 3 * k) * side, -1],
              12,
            ),
            0.3,
            4,
          ),
          HUMAN_WRINKLE_ZONE.glabella,
          {
            depth: r.range(0.55, 0.75) * (k === 0 ? 1 : 0.7),
            width: r.range(1, 1.2),
            shoulder: 3,
            roll: 0.35,
            taper: [3, 4],
            wander: 0.35,
            breaks: 0.1,
          },
        );
      }
    }
  }

  // Short horizontal lines across the bridge.
  function layNoseRoot(): void {
    const r: IStream = stream(seedMid ^ 0x77);
    for (let k: number = 0; k < 3; ++k) {
      const y: number = face.noseRoot[1] + 1 + k * r.range(2.6, 3.2);
      const half: number = r.range(7, 10) - k * 1.2;
      add(
        wobble(
          r,
          hermite([-half, y + 0.8], [half, y + 0.8], [2 * half, -2.8], [2 * half, 2.8]),
          0.3,
          4,
        ),
        HUMAN_WRINKLE_ZONE.noseRoot,
        {
          depth: r.range(0.7, 0.9) * (k === 1 ? 1 : 0.75),
          width: r.range(0.75, 0.9),
          shoulder: 3.5,
          roll: 0.35,
          taper: [3.5, 3.5],
          wander: 0.4,
          breaks: 0.15,
        },
      );
    }
  }

  // Fine lines cross the borders of both lips, and folds cross the lips.
  function layLips(): void {
    const zone: number = HUMAN_WRINKLE_ZONE.lipLines;
    const r: IStream = stream(seedMid ^ 0x1234);
    for (let s: number = -16; s <= 16; s += r.range(1.7, 2.8)) {
      const rise: number = r.range(3.5, 9) * (1 - Math.abs(s) / 26);
      const y: number = face.upperLipBorder - 0.5 - 0.012 * s * s;
      add(
        wobble(
          r,
          [
            [s, y],
            [s * 1.12, Math.min(y + rise, face.noseBase - 2)],
          ],
          0.15,
          3,
        ),
        zone,
        {
          depth: r.range(0.18, 0.3),
          width: r.range(0.32, 0.4),
          shoulder: 2.4,
          taper: [0.8, 2.5],
          wander: 0.5,
          breaks: 0.15,
        },
      );
    }
    for (let s: number = -12; s <= 12; s += r.range(2.4, 3.6)) {
      const drop: number = r.range(2, 5) * (1 - Math.abs(s) / 20);
      const y: number = face.lowerLipBorder + 0.5 + 0.01 * s * s;
      add(
        wobble(
          r,
          [
            [s, y],
            [s * 1.1, y - drop],
          ],
          0.15,
          3,
        ),
        zone,
        {
          depth: r.range(0.08, 0.15),
          width: 0.28,
          shoulder: 2.4,
          taper: [0.8, 2],
          wander: 0.5,
          breaks: 0.2,
        },
      );
    }
    for (let s: number = -18; s <= 18; s += r.range(1.3, 2.1))
      for (const lip of [1, -1]) {
        const from: number = face.mouthLine + 1.2 * lip;
        const to: number = lip > 0
          ? face.upperLipBorder - 0.8 - 0.01 * s * s
          : face.lowerLipBorder + 1 + 0.008 * s * s;
        if ((to - from) * lip < 1.5) continue;
        add(
          wobble(
            r,
            [
              [s, from],
              [s * 1.04, to],
            ],
            0.12,
            2,
          ),
          zone,
          {
            depth: r.range(0.05, 0.11) * (1 - (Math.abs(s) / 21) * 0.6),
            width: 0.22,
            shoulder: 2.2,
            taper: [1, 1],
            wander: 0.6,
            breaks: 0.25,
          },
        );
      }
  }

  // Dimples of the chin muscle and a deeper crease under the lower lip.
  function layChin(): void {
    const r: IStream = stream(seedMid ^ 0x4321);
    const dimples: IPoint[] = [];
    for (let tries: number = 0; tries < 400 && dimples.length < 34; ++tries) {
      const dx: number = r.range(-14, 14);
      const dy: number = r.range(-9, 9);
      if (Math.hypot(dx / 14, dy / 9) > 1) continue;
      const p: IPoint = [face.chin[0] + dx, face.chin[1] + dy];
      if (dimples.some((q: IPoint): boolean => distance(p, q) < 2.6)) continue;
      dimples.push(p);
      add({ points: [p], seed: r.next() | 0 }, HUMAN_WRINKLE_ZONE.chin, {
        depth: r.range(0.1, 0.24),
        width: r.range(0.8, 1.3),
        shoulder: 1.9,
        taper: [0, 0],
        wander: 0,
      });
    }
    const y: number = face.lowerLipBorder - 6.5;
    add(
      wobble(r, hermite([-13, y + 2.5], [13, y + 2.5], [26, -8], [26, 8]), 0.35, 5),
      HUMAN_WRINKLE_ZONE.chin,
      {
        depth: 0.35,
        width: 0.9,
        shoulder: 2.6,
        taper: [5, 5],
        wander: 0.3,
      },
    );
  }

  function laySide(r: IStream, side: 1 | -1): void {
    const crow: number = side > 0
      ? HUMAN_WRINKLE_ZONE.crowsFeetRight
      : HUMAN_WRINKLE_ZONE.crowsFeetLeft;
    const naso: number = side > 0
      ? HUMAN_WRINKLE_ZONE.nasolabialRight
      : HUMAN_WRINKLE_ZONE.nasolabialLeft;
    const corner: number = side > 0
      ? HUMAN_WRINKLE_ZONE.mouthCornerRight
      : HUMAN_WRINKLE_ZONE.mouthCornerLeft;
    function mirror(x: number, y: number): IPoint {
      return [x * side, y];
    }

    // A fan beyond the outer corner of the eye bends down as it leaves.
    const cx: number = face.eyeOuter[0] + 4.5;
    const cy: number = face.eyeOuter[1];
    for (const angle of [-40, -26, -12, 2, 16, 30, 42]) {
      const a: number = angle + r.range(-5, 5);
      const r0: number = r.range(2.5, 6);
      const r1: number = r.range(18, 26) - Math.abs(a) * 0.08;
      const ux: number = Math.cos(a * DEGREE);
      const uy: number = Math.sin(a * DEGREE);
      const bend: number = -r.range(0.5, 2.5) - Math.max(0, -a) * 0.03;
      const p0: IPoint = [cx + ux * r0, cy + uy * r0];
      const p2: IPoint = [cx + ux * r1, cy + uy * r1 + bend];
      const depth: number = r.range(0.6, 0.85) *
        (0.6 +
        0.4 * (1 -
        Math.abs(a) / 60));
      add(
        wobble(
          r,
          hermite(
            mirror(p0[0], p0[1]),
            mirror(p2[0], p2[1]),
            mirror(ux * (r1 - r0), uy * (r1 - r0) + bend * 0.4),
            mirror(ux * (r1 - r0), uy * (r1 - r0) + bend * 1.6),
            12,
          ),
          0.3,
          5,
        ),
        crow,
        {
          depth,
          width: r.range(0.65, 0.8),
          shoulder: 3.4,
          roll: 0.35,
          taper: [3, 7],
          wander: 0.45,
          breaks: r.range(0, 0.2),
        },
      );
      // A finer branch splits off part way out.
      if (r.float() < 0.6) {
        const split: number = r.range(0.35, 0.6);
        const px: number = p0[0] + (p2[0] - p0[0]) * split;
        const py: number = p0[1] + (p2[1] - p0[1]) * split;
        const turn: number = (a +
          r.range(8, 16) * (r.float() < 0.5 ? -1 : 1)) *
          DEGREE;
        const run: number = r.range(5, 9);
        add(
          wobble(
            r,
            [
              mirror(px, py),
              mirror(px + Math.cos(turn) * run, py + Math.sin(turn) * run),
            ],
            0.25,
            3,
          ),
          crow,
          {
            depth: depth * 0.45,
            width: 0.38,
            shoulder: 2.6,
            taper: [1.5, 3],
            breaks: 0.2,
          },
        );
      }
    }
    // Fine lines between the main ones, mostly broken.
    for (let k: number = 0; k < 9; ++k) {
      const a: number = r.range(-46, 46) * DEGREE;
      const r0: number = r.range(5, 10);
      const r1: number = r0 + r.range(5, 10);
      add(
        wobble(
          r,
          [
            mirror(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0),
            mirror(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1 - 0.8),
          ],
          0.25,
          3,
        ),
        crow,
        {
          depth: r.range(0.08, 0.15),
          width: 0.32,
          shoulder: 2.4,
          taper: [2, 2],
          wander: 0.6,
          breaks: 0.4,
        },
      );
    }
    // Folds under the lower lid follow the lid.
    for (let k: number = 0; k < 3; ++k) {
      const rx: number = face.eyeRadius[0] + 0.5 + k * r.range(2.2, 3);
      const ry: number = face.eyeRadius[1] + 1.5 + k * r.range(2, 2.8);
      const from: number = r.range(-150, -128);
      const to: number = r.range(-48, -28);
      const points: IPoint[] = [];
      for (let a: number = from; a <= to; a += 6)
        points.push(mirror(
          face.eye[0] + rx * Math.cos(a * DEGREE) + 1.5,
          face.eye[1] + ry * Math.sin(a * DEGREE),
        ));
      if (side < 0) points.reverse();
      add(wobble(r, points, 0.3, 4), crow, {
        depth: r.range(0.35, 0.45) * (k === 0 ? 1.2 : 1),
        width: r.range(0.55, 0.65),
        shoulder: 3,
        roll: 0.35,
        taper: [5, 5],
        wander: 0.5,
        breaks: r.range(0.15, 0.35),
      });
    }

    // Oblique creases run down the side of the nose bridge.
    const slant: number = Math.hypot(0.83, 0.55);
    for (let k: number = 0; k < 4; ++k) {
      const step: number = (k * r.range(2, 2.5)) / slant;
      const p0: IPoint = [
        4.5 + 0.83 * step,
        face.noseRoot[1] - 4 + 0.55 * step - k * 1.2,
      ];
      const scale: number = k === 3 ? 0.6 : 1;
      const p2: IPoint = [
        p0[0] + r.range(4.5, 6) * scale,
        p0[1] - r.range(8, 11) * scale,
      ];
      add(
        wobble(
          r,
          hermite(
            mirror(p0[0], p0[1]),
            mirror(p2[0], p2[1]),
            mirror(p2[0] - p0[0] + 1.4, p2[1] - p0[1] + 1),
            mirror(p2[0] - p0[0] - 1.4, p2[1] - p0[1] - 1),
            10,
          ),
          0.2,
          4,
        ),
        HUMAN_WRINKLE_ZONE.bunnyLines,
        {
          depth: r.range(0.6, 0.8) * scale,
          width: r.range(0.6, 0.72),
          shoulder: 3,
          roll: 0.35,
          taper: [2.5, 4],
          wander: 0.35,
          breaks: 0.1,
        },
      );
    }

    // The nasolabial crease, with the cheek rolling over it, and a faint
    // second line further out.
    const a: IPoint = [face.noseWing[0] + 2.5, face.noseWing[1] - 3];
    const c: IPoint = [face.mouthCorner[0] + 5.5, face.mouthCorner[1] - 7];
    const drop: number = c[1] - a[1];
    const fold: ILine = wobble(
      r,
      hermite(
        mirror(a[0], a[1]),
        mirror(c[0], c[1]),
        mirror(20, drop + 8),
        mirror(2 * (c[0] - a[0]) - 20, drop - 8),
        24,
      ),
      0.35,
      8,
    );
    add(fold, naso, {
      depth: r.range(0.45, 0.55),
      width: r.range(1.1, 1.3),
      shoulder: 3,
      bulge: r.range(1.6, 2),
      bulgeOffset: 5,
      bulgeWidth: 5.5,
      bulgeSide: outside(fold, side),
      taper: [9, 9],
      wander: 0.25,
    });
    add(
      wobble(
        r,
        hermite(
          mirror(a[0] + 6.5, a[1] - 6),
          mirror(c[0] + 6, c[1] + 2),
          mirror(21, drop + 16),
          mirror(2 * (c[0] - a[0]) - 22, drop),
        ),
        0.5,
        6,
      ),
      naso,
      {
        depth: r.range(0.1, 0.16),
        width: 0.55,
        shoulder: 2.6,
        taper: [6, 6],
        breaks: 0.35,
        wander: 0.5,
      },
    );

    // A short crease continues down from the mouth corner with a small roll.
    const [mx, my]: readonly [number, number] = face.mouthCorner;
    const crease: ILine = wobble(
      r,
      hermite(
        mirror(mx + 1.5, my - 1.5),
        mirror(mx + 5.5, my - 23),
        mirror(6, -19),
        mirror(2, -24),
      ),
      0.3,
      6,
    );
    add(crease, corner, {
      depth: r.range(0.3, 0.4),
      width: r.range(0.75, 0.85),
      shoulder: 2.8,
      bulge: r.range(0.5, 0.6),
      bulgeOffset: 3.2,
      bulgeWidth: 3.2,
      bulgeSide: outside(crease, side),
      taper: [3, 8],
      wander: 0.35,
    });
    add(
      wobble(
        r,
        [mirror(mx - 1.5, my + 0.3), mirror(mx + 3.5, my + 1.2)],
        0.15,
        2,
      ),
      corner,
      { depth: 0.18, width: 0.38, shoulder: 2.4, taper: [1.2, 2.5] },
    );
  }
}

/** A place on the unwrapped face, millimetres. */
type IPoint = readonly [number, number];

/** A polyline with the seed of its variation. */
interface ILine {
  readonly points: readonly IPoint[];
  readonly seed: number;
}

/** A curve's cross-section before its defaults are filled. */
interface IShape {
  readonly depth: number;
  readonly width: number;
  readonly shoulder: number;
  readonly roll?: number;
  readonly bulge?: number;
  readonly bulgeOffset?: number;
  readonly bulgeWidth?: number;
  readonly bulgeSide?: number;
  readonly taper?: readonly [number, number];
  readonly wander?: number;
  readonly breaks?: number;
  readonly pairZone?: number;
}

/** Sequential draws under one 32-bit seed. */
interface IStream {
  next(): number;
  float(): number;
  range(a: number, b: number): number;
}

const DEGREE: number = Math.PI / 180;

/** Separates this module's counters from other draws under one seed. */
const STREAM: number = 0x77726e6b;

function stream(seed: number): IStream {
  let index: number = 0;
  function next(): number {
    return AutoMovieGeometryRandom.philox4x32(
      [index++, 0, 0, 0],
      [seed >>> 0, STREAM],
    )[0];
  }
  function float(): number {
    return next() / 4294967296;
  }
  return {
    next,
    float,
    range: (a: number, b: number): number => a + float() * (b - a),
  };
}

function distance(a: IPoint, b: IPoint): number {
  return Math.hypot(a[0] - b[0], a[1] - b[1]);
}

/** Resample to one millimetre steps and let the line wander sideways. */
function wobble(
  r: IStream,
  points: readonly IPoint[],
  amplitude: number,
  scale: number,
): ILine {
  const seed: number = r.next() | 0;
  const dense: IPoint[] = [];
  for (let i: number = 0; i + 1 < points.length; ++i) {
    const a: IPoint = points[i]!;
    const b: IPoint = points[i + 1]!;
    const steps: number = Math.max(1, Math.ceil(distance(a, b)));
    for (let k: number = 0; k < steps; ++k)
      dense.push([a[0] + ((b[0] - a[0]) * k) / steps, a[1] + ((b[1] - a[1]) * k) / steps]);
  }
  dense.push(points[points.length - 1]!);
  let along: number = 0;
  return {
    points: dense.length < 3 ? dense : dense.map((
      point: IPoint,
      i: number,
    ): IPoint => {
      if (i > 0) along += distance(point, dense[i - 1]!);
      const a: IPoint = dense[Math.max(i - 1, 0)]!;
      const b: IPoint = dense[Math.min(i + 1, dense.length - 1)]!;
      const length: number = distance(a, b);
      const ux: number = length > 0 ? (b[0] - a[0]) / length : 1;
      const uy: number = length > 0 ? (b[1] - a[1]) / length : 0;
      const w: number = (noiseHumanWrinkle(along / scale, seed) * 2 - 1) * amplitude;
      return [point[0] - uy * w, point[1] + ux * w];
    }),
    seed: r.next() | 0,
  };
}

/**
 * Points of a Hermite span from one marker to another.
 *
 * @param from First marker.
 * @param to Last marker.
 * @param leave Tangent at the first marker over the whole span.
 * @param arrive Tangent at the last marker over the whole span.
 */
function hermite(from: IPoint, to: IPoint, leave: IPoint, arrive: IPoint, steps: number = 16): IPoint[] {
  const span: IAutoMovieCurveMath64.Span = AutoMovieGeometryCurveMath64.hermite(
    [...from, 0], [...to, 0], [...leave, 0], [...arrive, 0], 1,
  );
  return Array.from({ length: steps + 1 }, (_: unknown, i: number): IPoint => {
    const [x, y]: AutoMovieVector3Tuple = AutoMovieGeometryCurveMath64.cubic(span, i / steps);
    return [x, y];
  });
}

/** The side of the line facing away from the midline, as UMA's `FixBulgeSide`. */
function outside(line: ILine, side: number): number {
  const first: IPoint = line.points[0]!;
  const last: IPoint = line.points[line.points.length - 1]!;
  return Math.sign(first[1] - last[1]) === side ? 1 : -1;
}

/*
 * The functions above are derived from UMA.
 *
 * MIT License
 *
 * Copyright (c) 2013 Fernando Ribeiro
 *
 * Permission is hereby granted, free of charge, to any person obtaining a copy
 * of this software and associated documentation files (the "Software"), to deal
 * in the Software without restriction, including without limitation the rights
 * to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
 * copies of the Software, and to permit persons to whom the Software is
 * furnished to do so, subject to the following conditions:
 *
 * The above copyright notice and this permission notice shall be included in
 * all copies or substantial portions of the Software.
 *
 * THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
 * IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
 * FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
 * AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
 * LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
 * OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN
 * THE SOFTWARE.
 */
