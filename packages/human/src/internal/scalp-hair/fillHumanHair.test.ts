import assert from "node:assert/strict";
import { test } from "vitest";

import type { IHumanHairChart } from "./IHumanHairChart";
import type { IHumanHairRoots } from "./IHumanHairRoots";
import type { IHumanHairShell } from "./IHumanHairShell";
import type { IHumanHairStrands } from "./IHumanHairStrands";
import type { IHumanPickedHairRoots } from "./IHumanPickedHairRoots";
import { blurHumanHairField } from "./blurHumanHairField";
import { chartHumanHairCover } from "./chartHumanHairCover";
import { fillHumanHair } from "./fillHumanHair";
import { spreadHumanHairUndercoat } from "./spreadHumanHairUndercoat";

/** Radius of a round head, metres. */
const HEAD: number = 0.1;

/** Points of a hair. */
const POINTS: number = 12;

/** Two follicles per square millimetre over 40 by 80 mm of the crown. */
const roots: IHumanHairRoots = plant(6_400);

function plant(count: number): IHumanHairRoots {
  const positions: Float64Array = new Float64Array(3 * count);
  const normals: Float64Array = new Float64Array(3 * count);
  for (let i: number = 0; i < count; ++i) {
    // The lattice of the plastic number spreads every leading share evenly.
    const x: number = 0.04 * ((0.7548776662 * (i + 1)) % 1 - 0.5);
    const z: number = 0.08 * ((0.5698402910 * (i + 1)) % 1 - 0.5);
    const y: number = Math.sqrt(HEAD ** 2 - x * x - z * z);
    positions.set([x, y, z], 3 * i);
    normals.set([x / HEAD, y / HEAD, z / HEAD], 3 * i);
  }
  return {
    count, positions, normals,
    edges: new Float64Array(count).fill(0.05),
    keys: Uint32Array.from({ length: count }, (_: unknown, i: number): number => i + 1),
  };
}

/** Lay every hair along the head for 60 mm away from a part along x. */
function comb({ count, positions: from, stands, keys }: IHumanPickedHairRoots): IHumanHairStrands {
  const positions: Float64Array = new Float64Array(3 * POINTS * count);
  const radii: Float32Array = new Float32Array(POINTS * count);
  for (let i: number = 0; i < count; ++i) {
    const [x, y, z]: number[] = [from[3 * i]!, from[3 * i + 1]!, from[3 * i + 2]!];
    const ring: number = Math.hypot(y!, z!);
    for (let k: number = 0; k < POINTS; ++k) {
      const angle: number = Math.atan2(z!, y!) + (z! < 0 ? -1 : 1) * 0.06 * k / (POINTS - 1) / ring;
      positions.set([x!, 1.006 * ring * Math.cos(angle), 1.006 * ring * Math.sin(angle)], 3 * (POINTS * i + k));
      radii[POINTS * i + k] = 0.0000335 * stands[i]!;
    }
  }
  return { count, points: POINTS, positions, radii, tones: new Float32Array(count).fill(1), keys: Uint32Array.from(keys) };
}

/** Mean cover between two distances from the part. */
function measure({ count, points, positions, radii }: IHumanHairStrands, low: number, high: number): number {
  const chart: IHumanHairChart = chartHumanHairCover([0, 0, 0]);
  const cover: Float32Array = chart.field();
  for (let hair: number = 0; hair < count; ++hair)
    chart.walk(positions, points, hair, (cell: number, share: number, point: number): void => {
      cover[cell]! += 2 * share * radii[point]!;
    });
  let sum: number = 0;
  let cells: number = 0;
  for (let x: number = -0.01; x <= 0.01; x += 0.001)
    for (let away: number = low; away <= high; away += 0.001)
      for (const z of [-away, away]) {
        sum += cover[chart.locate(x, Math.sqrt(HEAD ** 2 - x * x - z * z), z)]!;
        ++cells;
      }
  return sum / cells;
}

test("the cover of a hair is its width by its length over the skin under it", (): void => {
  const chart: IHumanHairChart = chartHumanHairCover([0, 0, 0]);
  // A hair of 100 mm around the head, wherever it lies, covers 0.1 m2 per metre of width.
  for (const height of [0.06, 0, -0.06]) {
    const ring: number = Math.sqrt(HEAD ** 2 - height ** 2);
    const path: Float64Array = Float64Array.from({ length: 3 * 40 }, (_: unknown, i: number): number => {
      const angle: number = 0.1 / ring * Math.floor(i / 3) / 39;
      return [ring * Math.cos(angle), height, ring * Math.sin(angle)][i % 3]!;
    });
    let sum: number = 0;
    const angle: number = Math.acos(height / HEAD);
    chart.walk(path, 40, 0, (_: number, share: number): void => { sum += share; });
    // A cell is a hundredth of a radian wide on the chart.
    const cell: number = (HEAD / 100) ** 2 * Math.sin(angle) / angle;
    assert.ok(Math.abs(sum * cell / 0.1 - 1) < 0.01, `${height}: ${sum * cell}`);
  }
});

test("smoothing keeps the sum and an even field", (): void => {
  const field: Float32Array = new Float32Array(41 * 41);
  field[41 * 20 + 20] = 1;
  const wide: Float32Array = blurHumanHairField(field, 41, 3);
  assert.ok(Math.abs(wide.reduce((a: number, b: number): number => a + b) - 1) < 1e-4);
  assert.ok(Math.abs(wide[41 * 24 + 20]! - wide[41 * 20 + 24]!) < 1e-6);
  assert.ok(Math.abs(blurHumanHairField(new Float32Array(41 * 41).fill(2), 41, 3)[41 * 20 + 20]! - 2) < 1e-4);
});

test("added hairs close the scalp beside a part and leave a full sheet as it is", (): void => {
  const count: number = 3_000;
  const even: IHumanHairStrands = comb({ ...roots, stands: new Float64Array(roots.count).fill(1) });
  const filled: IHumanHairStrands = fillHumanHair(roots, count, (): number => 0, [0, 0, 0], 1, comb);
  assert.equal(filled.count, count);
  // Hairs of 67 micrometres at two per square millimetre cover 0.134 per millimetre of way.
  const bare: number = measure(even, 0.004, 0.006);
  assert.ok(Math.abs(bare / 0.67 - 1) < 0.25, `${bare}`);
  assert.ok(measure(filled, 0.004, 0.006) > 2.5 * bare);
  // Each added hair runs on under the sheet, which never gets thinner.
  assert.ok(measure(filled, 0.030, 0.034) > measure(even, 0.030, 0.034));
});

test("thin hair covers its share of what a full head covers beside a part", (): void => {
  const [thin, full]: number[] = [0.4, 1].map((part: number): number => {
    const own: IHumanHairRoots = plant(part * roots.count);
    const filled: IHumanHairStrands = fillHumanHair(own, Math.min(3_000, own.count), (): number => 0, [0, 0, 0], part, comb);
    return measure(filled, 0.004, 0.006);
  });
  assert.ok(Math.abs(thin! / full! / 0.4 - 1) < 0.1, `${thin} of ${full}`);
});

test("roots at a hairline are followed as seldom as the scalp there is to be covered", (): void => {
  // The line runs along x, and the hair grows away from it.
  const edges: Float64Array = Float64Array.from({ length: roots.count }, (_: unknown, i: number): number =>
    Math.abs(roots.positions[3 * i + 2]!));
  const filled: IHumanHairStrands = fillHumanHair({ ...roots, edges }, 3_000, (): number => 0, [0, 0, 0], 1, comb);
  const added: number[] = Array.from({ length: filled.count - 1_950 }, (_: unknown, i: number): number =>
    Math.abs(filled.positions[3 * POINTS * (1_950 + i) + 2]!));
  const near = (low: number, high: number): number => added.filter((z: number): boolean => z >= low && z < high).length;
  assert.ok(near(0, 0.002) < 0.25 * near(0.004, 0.006), `${near(0, 0.002)} of ${near(0.004, 0.006)}`);
});

test("half of the hairs fan out between their roots and their tips and stay off the skin", (): void => {
  const strands: IHumanHairStrands = comb({ ...roots, stands: new Float64Array(roots.count).fill(2) });
  const shell: IHumanHairShell = {
    radius: (): number => HEAD,
    clear: (points: Float64Array, at: number, margin: number): void => {
      const far: number = Math.hypot(points[at]!, points[at + 1]!, points[at + 2]!);
      const out: number = Math.max(1, (HEAD + margin) / far);
      for (let axis: number = at; axis < at + 3; ++axis) points[axis]! *= out;
    },
  };
  const fanned: IHumanHairStrands = spreadHumanHairUndercoat(strands, shell, [0, 0, 0]);
  let moved: number = 0;
  let aside: number = 0;
  for (let i: number = 0; i < strands.count; ++i) {
    const inner: boolean = fanned.tones[i]! < 1;
    if (inner) ++moved;
    for (let k: number = 0; k < POINTS; ++k) {
      const at: number = 3 * (POINTS * i + k);
      const shift: number = Math.abs(fanned.positions[at]! - strands.positions[at]!);
      aside = Math.max(aside, shift);
      if (!inner || k === 0 || k === POINTS - 1) assert.equal(shift, 0);
      if (k > 0) assert.ok(Math.hypot(...fanned.positions.subarray(at, at + 3)) > HEAD + 0.0005);
    }
  }
  assert.ok(Math.abs(moved / strands.count - 0.55) < 0.03, `${moved}`);
  assert.ok(aside > 0.005 && aside < 0.054, `${aside}`);
});
