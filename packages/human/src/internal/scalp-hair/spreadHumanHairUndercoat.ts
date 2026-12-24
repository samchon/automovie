import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanHairChart } from "./IHumanHairChart";
import type { IHumanHairRandom } from "./IHumanHairRandom";
import type { IHumanHairShell } from "./IHumanHairShell";
import type { IHumanHairStrands } from "./IHumanHairStrands";
import { HUMAN_HAIR_FULL_COVER as FULL } from "./HUMAN_HAIR_FULL_COVER";
import { blurHumanHairField } from "./blurHumanHairField";
import { chartHumanHairCover } from "./chartHumanHairCover";
import { createHumanHairRandom } from "./createHumanHairRandom";
import { easeHumanHair as ease } from "./easeHumanHair";

/**
 * Fan half of the hairs out under the visible sheet of a cut.
 *
 * Hairs that all lie in the direction of the comb leave open whatever gap parts
 * two locks. `spreadUndercoat` of Humanoit's src/hair-studio/curves.js at ab8ca9cf
 * (MIT) moves about half of them aside, up to 34 mm in the plane that touches
 * the head, and a little nearer to it. The move grows from the root over 45 mm
 * and is gone at the tip. It starts 12 mm behind the root here, since a fanned hair
 * lies bare beside a part and crosses the others. `balance` of the same file then moves them from the
 * denser of their two sides to the thinner by at most 20 mm. A plane leaves a
 * round head, by 5.6 mm at 34 mm, which would bring a hair through the sheet
 * over it. So each point keeps its distance from the middle of the head, and
 * the more it lies on top, its height over the skin of the place it is moved to. As in its
 * `limitFill`, no hair moves where the sheet itself does not lie, so the face
 * and the outline stay as cut.
 *
 * The source measures cover on a shell of 10 mm cells. The chart of the fill is
 * finer and gives the same number. Its places on its own head, the brow and the
 * nape, follow from the sheet here.
 *
 * @param strands Hair of the cut.
 * @param shell Skin the hair stays outside.
 * @param centre Middle of the head, figure metres.
 */
export function spreadHumanHairUndercoat(
  strands: IHumanHairStrands,
  shell: IHumanHairShell,
  centre: AutoMovieVector3Tuple,
): IHumanHairStrands {
  const { count, points, radii, locks }: IHumanHairStrands = strands;
  const positions: Float64Array = strands.positions.slice();
  const tones: Float32Array = strands.tones.slice();
  const random: IHumanHairRandom = createHumanHairRandom(UNDER);
  const chart: IHumanHairChart = chartHumanHairCover(centre);
  const measure = (): Float32Array => {
    const cover: Float32Array = chart.field();
    for (let hair: number = 0; hair < count; ++hair)
      chart.walk(positions, points, hair, (cell: number, share: number, point: number): void => {
        cover[cell]! += 2 * share * radii[point]!;
      });
    return blurHumanHairField(cover, chart.width, 3);
  };

  const sheet: Float32Array = measure();
  const inner: number[] = [];
  const last: number = points - 1;
  // Cover to the left and right of each point of the hair being moved.
  const sides: Float64Array = new Float64Array(2 * points);
  for (let hair: number = 0; hair < count; ++hair) {
    const share: number = random.next();
    const aside: number = REACH * random.signed();
    if (locks?.singles[hair] === 1 || share > HALF) continue;
    inner.push(hair);
    move(hair, (_: number, t: number, way: number, ratio: number): readonly [number, number] => {
      const weight: number = ease(0.012, 0.057, way) * (1 - ease(0.7, 1, t)) *
        (0.16 + 0.84 * (1 - ease(1.22, 1.95, ratio)));
      return [aside * weight, 0.36 * weight * Math.min(0.15, Math.max(0, 1 - 1.025 / ratio))];
    });
  }
  const spread: Float32Array = measure();
  for (const hair of inner) {
    move(hair, (cells: number, t: number, way: number, ratio: number): readonly [number, number] => {
      const [left, right]: readonly [number, number] = [sides[2 * cells]!, sides[2 * cells + 1]!];
      if (left === 0 || right === 0) return [0, 0];
      const weight: number = 0.020 * ease(0, 0.028, way) * (1 - ease(0.84, 1, t)) * (1 - ease(1.25, 1.8, ratio)) *
        ease(0, FULL, Math.min(left, right));
      return [weight * (left - right) / (left + right), 0.22 * weight];
    }, spread);
    tones[hair]! *= 0.73;
  }
  return { ...strands, positions, tones };

  /**
   * Move the points of one hair aside and toward the head.
   *
   * @param rule Takes the point, its share of the hair, the way from the root and
   *   the distance over that of the skin, and gives the way aside in metres
   *   and the share of the distance to the head.
   * @param sided Cover to read 12 mm to both sides of each point.
   */
  function move(
    hair: number,
    rule: (point: number, t: number, way: number, ratio: number) => readonly [number, number],
    sided?: Float32Array,
  ): void {
    const start: number = 3 * points * hair;
    const shifts: Float64Array = new Float64Array(3 * points);
    const at = (k: number, axis: number): number => positions[start + 3 * k + axis]! - centre[axis]!;
    let [u, v, w]: number[] = [0, 0, 0];
    let arc: number = 0;
    for (let k: number = 1; k < last; ++k) {
      const [x, y, z]: number[] = [at(k, 0), at(k, 1), at(k, 2)];
      // The head goes on below its middle as a cylinder.
      const up: number = Math.max(0, y!);
      const from: number = Math.max(0, k - 3);
      const to: number = Math.min(last, k + 3);
      const [tx, ty, tz]: number[] = [0, 1, 2].map((axis: number): number => at(to, axis) - at(from, axis));
      const [ax, ay, az]: number[] = [up * tz! - z! * ty!, z! * tx! - x! * tz!, x! * ty! - up * tx!];
      const size: number = Math.max(1e-9, Math.hypot(ax!, ay!, az!));
      u = 0.58 * u! + 0.42 * ax! / size;
      v = 0.58 * v! + 0.42 * ay! / size;
      w = 0.58 * w! + 0.42 * az! / size;
      arc += Math.hypot(x! - at(k - 1, 0), y! - at(k - 1, 1), z! - at(k - 1, 2));
      const chord: number = Math.hypot(x! - at(0, 0), y! - at(0, 1), z! - at(0, 2));
      if (sided !== undefined)
        [-1, 1].forEach((side: number, i: number): void => {
          sides[2 * k + i] = sided[chart.locate(
            centre[0] + x! + side * 0.012 * u!, centre[1] + y! + side * 0.012 * v!, centre[2] + z! + side * 0.012 * w!,
          )]!;
        });
      const far: number = Math.hypot(x!, y!, z!);
      const [aside, down]: readonly [number, number] = rule(k, k / last, (arc + chord) / 2, far / shell.radius(x!, y!, z!));
      const there: number = sheet[chart.locate(
        centre[0] + x! + aside * u!, centre[1] + y! + aside * v!, centre[2] + z! + aside * w!,
      )]!;
      const kept: number = Math.min(1, there / FULL);
      const [px, py, pz]: number[] = [x! + aside * u!, up + aside * v!, z! + aside * w!];
      const reach: number = Math.hypot(x!, up, z!);
      const slope: number = shell.radius(px!, py!, pz!) / shell.radius(x!, up, z!) - 1;
      // Hair at the sides hangs free, and the ears under it do not carry it.
      const scale: number = (1 - down) * reach / Math.hypot(px!, py!, pz!) * (1 + up / reach * slope);
      shifts[3 * k] = kept * (scale * px! - x!);
      shifts[3 * k + 1] = kept * (scale * py! - up);
      shifts[3 * k + 2] = kept * (scale * pz! - z!);
    }
    // Only the moves are smoothed, both ways, or a curl would lose its bends.
    for (let i: number = 3; i < shifts.length - 3; ++i) shifts[i] = 0.68 * shifts[i]! + 0.32 * shifts[i - 3]!;
    for (let i: number = shifts.length - 4; i >= 3; --i) shifts[i] = 0.68 * shifts[i]! + 0.32 * shifts[i + 3]!;
    const point: Float64Array = new Float64Array(3);
    for (let k: number = 1; k < last; ++k) {
      for (let axis: number = 0; axis < 3; ++axis) point[axis] = at(k, axis) + shifts[3 * k + axis]!;
      shell.clear(point, 0, 0.00055 + 0.00225 * ease(0, 4 / 23, k / last));
      for (let axis: number = 0; axis < 3; ++axis) positions[start + 3 * k + axis] = point[axis]! + centre[axis]!;
    }
  }
}

/** Share of the hairs that fan out. */
const HALF: number = 0.55;

/** Farthest that one is moved aside, metres. */
const REACH: number = 0.034;

/** Opens the undercoat apart from the growth. */
const UNDER: number = 0x2f6b91c5;
