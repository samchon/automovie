import {
  AutoMovieGeometryMath,
  AutoMovieGeometryUnitStepOperations,
} from "@automovie/geometry";

import type { IHumanHairRandom } from "../scalp-hair/IHumanHairRandom";
import { createHumanHairRandom } from "../scalp-hair/createHumanHairRandom";
import { HUMAN_BROW_GROOM } from "./HUMAN_BROW_GROOM";
import type { IHumanBrowGroom } from "./IHumanBrowGroom";
import type { IHumanBrowLayout } from "./IHumanBrowLayout";
import type { IHumanBrowLine } from "./IHumanBrowLine";
import { interpolateHumanBrowGuide } from "./interpolateHumanBrowGuide";

/**
 * Lay every hair of one brow over the front view of its middle line.
 *
 * The groom gives the locks and their lengths. The first rows
 * grow upright, the rows over the body cross each other and the tail follows
 * the temple. Each hair has its own root, tip, bend, width and shade.
 *
 * Terminal brow hair widths follow natural human brow caliber (~0.09-0.13 mm)
 * without double-shrinking by opacity, so hairs remain crisp and directional
 * across the 3-layer card mipmaps at both close-up and whole-body distances.
 * Brow band fullness scales smoothly with `line.fullness` (0 gracile/female to
 * 1 robust/male) and with authored `thickness`.
 *
 * @reference [Humanoit](https://github.com/azakhary/humanoit): the lock layout and
 *   directional flow of its brows, ported
 *
 * @param line Middle line of one side.
 * @param side The wearer's side.
 * @param thickness Authored factor on the brow's height.
 * @param density Authored density.
 * @param seed The person's seed.
 * @param length Mean length of a hair over the body of the brow, millimetres.
 */
export function layoutHumanBrowHairs(
  line: IHumanBrowLine,
  side: "left" | "right",
  thickness: number,
  density: number,
  seed: number,
  length: number = HUMAN_BROW_GROOM.length.body,
): IHumanBrowLayout {
  const { clamp, hypot, sin }: typeof AutoMovieGeometryMath = AutoMovieGeometryMath;
  const { stations, fullness = 0 }: IHumanBrowLine = line;
  const { perMm, cluster, segments, length: long, width: wide }: IHumanBrowGroom = HUMAN_BROW_GROOM;
  const headWidth: number = (wide.head +
    MALE_HEAD_WIDTH_ADD * fullness) *
    thickness;
  const tailWidth: number = (wide.tail +
    MALE_TAIL_WIDTH_ADD * fullness) *
    thickness;
  const guide: ReturnType<typeof interpolateHumanBrowGuide> = interpolateHumanBrowGuide(
    stations.map(
      (
        [lateral, height]: readonly [number, number],
        i: number,
      ): [number, number, number] => {
        const along: number = i / (stations.length - 1);
        // Keep body fullness up through the lateral-third arch before tapering to the tail.
        const taperAlong: number = AutoMovieGeometryUnitStepOperations.smoothstepBetween(0.28, 1, along);
        return [
          lateral,
          height,
          headWidth + (tailWidth - headWidth) * taperAlong,
        ];
      },
    ),
  );
  const span: number = 1000 * guide.span;
  const guides: number = Math.max(1, Math.round(perMm * span));

  /** The middle line, straight on past either end. */
  function section(
    t: number,
  ): readonly [lateral: number, height: number, width: number] {
    const held: number = clamp(t, 0, 1);
    const at: ReturnType<typeof guide> = guide(held);
    if (held === t) return at;
    const inner: ReturnType<typeof guide> = guide(held === 0 ? STEP : 1 - STEP);
    const beyond: number = Math.abs(t - held) / STEP;
    return [
      at[0] + beyond * (at[0] - inner[0]),
      at[1] + beyond * (at[1] - inner[1]),
      at[2],
    ];
  }

  const rows: number = segments + 1;
  const count: number = guides * cluster * rows * 2;
  const places: Float64Array = new Float64Array(3 * count);
  const shades: Float32Array = new Float32Array(guides * cluster);
  const sign: number = side === "right" ? 1 : -1;
  const random: IHumanHairRandom = createHumanHairRandom(
    (side === "left" ? 3135 : 27752) ^ Math.imul(seed, 0x9e3779b9),
  );
  const rand: () => number = random.next;
  const noise: () => number = (): number => random.next() - 0.5;
  const way: Float64Array = new Float64Array(2 * rows);
  const densityScale: number = (0.24 +
    0.90 * density) *
    AutoMovieGeometryUnitStepOperations.smoothstepBetween(0, 0.25, density);
  const caliberGain: number = 1 + 0.12 * fullness;
  let vertex: number = 0;
  for (let n: number = 0; n < guides; ++n) {
    const t0: number = 0.012 + 0.923 * (n + rand()) / guides;
    const inner: number = 1 - AutoMovieGeometryUnitStepOperations.smoothstepBetween(0.015, 0.27, t0);
    const outer: number = AutoMovieGeometryUnitStepOperations.smoothstepBetween(0.57, 0.98, t0);
    const band: number = 2 * ((0.618034 * n + 0.21 * rand()) % 1) - 1;
    // Keep soft full vertical spread across the medial head while angling upward.
    const row: number = band * (0.94 - 0.14 * inner) - 0.16 * inner;
    const wave: number = 0.095 * sin(38 * t0 + sign) +
      0.06 * sin(66 * t0);
    const flat: number = -0.06 + 0.11 * row + wave + 0.42 * noise();
    const upright: number = 0.62 + 0.47 * noise();
    const goal: number = flat + inner * (upright - flat);
    const open: number = long.body + outer * (long.tail - long.body);
    const reach: number = length / long.body *
      ((open + inner * (long.head - open)) *
      (0.82 + 0.39 * rand()) + 1.72 * noise());
    const arch: number = 0.08 + 0.17 * rand();
    for (let strand: number = 0; strand < cluster; ++strand) {
      const stray: boolean = rand() < 0.057;
      const t: number = t0 + noise() * (0.028 + 0.045 * inner);
      const root: number = row +
        0.52 * noise() +
        (stray ? 0.21 * Math.sign(row) : 0);
      const end: number = goal + 0.63 * noise() + (stray ? 1.21 * noise() : 0);
      const stretch: number = reach *
        (0.74 +
        0.54 * rand()) *
        (1 -
        0.22 * Math.abs(root)) *
        (stray ? 0.79 : 1);
      const bend: number = arch + 0.21 * noise() + 0.079 * inner;
      const tilt: number = 0.36 * noise();
      const lift: number = 0.13 + 0.42 * rand();
      const edge: number = AutoMovieGeometryUnitStepOperations.smoothstepBetween(0.68, 1.26, Math.abs(root));
      // Full terminal caliber across medial head and body; gently finer toward the narrower tail
      // so hair area density stays balanced rather than darkening into a marker line at the tail.
      const radius: number = (0.054 + 0.024 * rand()) * caliberGain *
        (1 - 0.16 * edge) *
        (1 - 0.28 * outer) *
        densityScale;
      shades[cluster * n + strand] = 0.43 + 0.53 * rand();
      const softness: number = clamp(
        (0.80 + 0.20 * rand()) *
        (stray ? 0.62 : 1) *
        (0.80 + 0.20 * AutoMovieGeometryUnitStepOperations.smoothstepBetween(0, 0.10, t)) *
        (1 - 0.24 * outer) *
        (1 - 0.20 * edge),
        0,
        1,
      );
      for (let k: number = 0; k < rows; ++k) {
        const u: number = k / segments;
        const [lateral, height, width]: ReturnType<typeof section> =
          section(t + u * (1 - 0.66 * inner * (1 - u)) * stretch / span);
        const rise: number = root + u * (1 - 0.41 * outer) * (end - root) +
          bend * sin(Math.PI * u) * (0.9 -
            0.34 * root) + 0.15 * tilt * sin(2 * Math.PI * u);
        way[2 * k] = lateral;
        way[2 * k + 1] = height + rise * width / 2;
      }
      for (let k: number = 0; k < rows; ++k) {
        const u: number = k / segments;
        const before: number = 2 * Math.max(0, k - 1);
        const after: number = 2 * Math.min(segments, k + 1);
        const dx: number = way[after]! - way[before]!;
        const dy: number = way[after + 1]! - way[before + 1]!;
        const taper: number = (0.72 + 0.28 * AutoMovieGeometryUnitStepOperations.smoothstepBetween(0, 0.20, u)) *
          (1 - 0.94 * u * u);
        const mass: number = 0.001 * radius * taper * softness /
          Math.max(1e-6, hypot(dx, dy));
        const stand: number = 0.001 * (0.052 + lift * sin(2.73 * u));
        for (const s of [-1, 1]) {
          places[vertex++] = way[2 * k]! - s * dy * mass;
          places[vertex++] = way[2 * k + 1]! + s * dx * mass;
          places[vertex++] = stand + 0.000005 * s;
        }
      }
    }
  }
  return { places, shades };
}

/** Arc over which the line's direction past an end is read. */
const STEP: number = 0.02;

/** Additional medial brow width for robust/male brows (9.6 mm -> 12.4 mm), metres. */
const MALE_HEAD_WIDTH_ADD: number = 0.0028;

/** Additional lateral tail width for robust/male brows (3.6 mm -> 4.8 mm), metres. */
const MALE_TAIL_WIDTH_ADD: number = 0.0012;
