import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanOralAnatomy,
  IAutoMovieHumanToothPlacement,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { HUMAN_TEST_FACES } from "../test/skin-rig/HUMAN_TEST_FACES";
import { deriveHumanMouthRelief } from "./deriveHumanMouthRelief";
import { readHumanMouthWall } from "./readHumanMouthWall";

/** Direct un-boxed 7x7 corner sampler matching the pre-optimization algorithm. */
function bruteForceRelief(
  mouth: IAutoMovieHumanOralAnatomy,
  jaw: IAutoMovieHumanToothPlacement["jaw"],
  plane: number,
  resting: readonly AutoMovieVector3Tuple[],
): { readonly columns: number; readonly heights: number[] } {
  const STEP: number = 1.5;
  const SAMPLES: number = 3;
  const side: 1 | -1 = jaw === "lower" ? 1 : -1;
  const wall = readHumanMouthWall(mouth, jaw);
  const teeth = mouth.teeth.filter((tooth) => tooth.jaw === jaw);
  const necks: number = teeth.length === 0
    ? mouth.ridge[0]
    : Math.max(...teeth.map(({ neck }) => neck[0]));
  const roof: readonly (readonly [x: number, y: number])[] = [
    mouth.ridge,
    ...mouth.cavity.map(({ x, y, up }) => [x, y + up] as const),
  ];
  const readRoof = (x: number): number => {
    let k: number = 0;
    while (k + 2 < roof.length && roof[k + 1]![0] > x) ++k;
    const [ahead, behind] = [roof[k]!, roof[k + 1]!];
    const t: number = Math.max(0, Math.min(1, (ahead[0] - x) / (ahead[0] - behind[0])));
    return ahead[1] + t * (behind[1] - ahead[1]);
  };
  const front: number = Math.max(
    mouth.front,
    ...(mouth.vermilion?.[jaw] ?? []).map(([x]) => x),
  );
  const back: number = jaw === "upper" || teeth.length === 0
    ? Math.min(...mouth.cavity.map(({ x }) => x))
    : Math.min(...teeth.map(({ neck, crown }) => neck[0] - crown.width)) - 2 * STEP;
  const half: number = Math.max(mouth.width, ...teeth.map(({ neck, crown }) => Math.abs(neck[2]) + crown.depth)) +
    2 * STEP;
  const columns: number = Math.ceil((front - back) / STEP) + 3;
  const rows: number = 2 * Math.ceil(half / STEP) + 1;
  const start: number = (side * (rows - 1) * STEP) / 2;
  const heights: number[] = [];
  for (let r = 0; r < rows; ++r)
    for (let c = 0; c < columns; ++c) {
      let most: number = 0;
      for (let i = -SAMPLES; i <= SAMPLES; ++i)
        for (let k = -SAMPLES; k <= SAMPLES; ++k) {
          const x: number = back + (c + i / (2 * SAMPLES)) * STEP;
          const z: number = start - side * (r + k / (2 * SAMPLES)) * STEP;
          const stands: number = wall(x, z) ?? plane;
          const covers: number = jaw === "upper" && x <= necks ? readRoof(x) : plane;
          most = Math.max(most, side * (stands - plane), side * (covers - plane));
        }
      heights.push(most / 1000);
    }
  for (const [x, y, z] of resting) {
    const c: number = Math.floor((1000 * x - back) / STEP);
    const r: number = Math.floor((side * (start - 1000 * z)) / STEP);
    if (c < 0 || r < 0 || c > columns - 2 || r > rows - 2) continue;
    const room: number = Math.max(0, side * (y - plane / 1000));
    for (const at of [0, 1, columns, columns + 1])
      heights[columns * r + c + at] = Math.min(heights[columns * r + c + at]!, room);
  }
  return { columns, heights };
}

test("a jaw without teeth keeps the relief of its lip, and the upper one its palate", (): void => {
  const mouth: Parameters<typeof deriveHumanMouthRelief>[0]["mouth"] = {
    teeth: [], stomion: 12, front: 76, width: 25, upper: 9, lower: 10, ridge: [57, 24],
    cavity: [55, 10].map((x) => ({ x, y: 12, width: 24, up: 14, down: 14, sweep: 0 })),
  };
  const point = ([x, y, z]: readonly [number, number, number]) => ({ x, y, z });
  for (const [jaw, plane, lip] of [["lower", 0, 12], ["upper", 26, 14]] as const) {
    const { corner, columns, heights } = deriveHumanMouthRelief({
      mouth, jaw, plane, resting: [], place: point, turn: point,
    });
    assert.ok([corner.x, corner.y, corner.z].every(Number.isFinite), `${jaw}: ${corner.x}`);
    assert.ok(columns > 0 && heights.length > 0 && heights.length % columns === 0);
    assert.ok(Math.abs(Math.max(...heights) - lip / 1000) < 1e-9, `${jaw}: ${Math.max(...heights)}`);
  }
});

test("matches un-boxed relief sampling bit-for-bit on adult jaws while pruning empty grid points", (): void => {
  const { mouth } = HUMAN_TEST_FACES.middle;
  const point = ([x, y, z]: readonly [number, number, number]) => ({ x, y, z });
  const resting: readonly AutoMovieVector3Tuple[] = [
    [(mouth.tongue.back + mouth.tongue.tip) / 2000, mouth.tongue.dorsum / 1000, 0],
    [(mouth.tongue.tip - 2) / 1000, mouth.tongue.tipTop / 1000, 0.004],
  ];
  for (const [jaw, plane, minSpeedup] of [
    ["upper", mouth.stomion + 20, 4],
    ["lower", mouth.stomion - 20, 2.5],
  ] as const) {
    let fastWallReads: number = 0;
    const fastMouth: IAutoMovieHumanOralAnatomy = new Proxy(mouth, {
      get(target, prop, receiver) {
        if (prop === "width") ++fastWallReads;
        return Reflect.get(target, prop, receiver);
      },
    });
    const fast = deriveHumanMouthRelief({
      mouth: fastMouth, jaw, plane, resting, place: point, turn: point,
    });

    let refWallReads: number = 0;
    const refMouth: IAutoMovieHumanOralAnatomy = new Proxy(mouth, {
      get(target, prop, receiver) {
        if (prop === "width") ++refWallReads;
        return Reflect.get(target, prop, receiver);
      },
    });
    const ref = bruteForceRelief(refMouth, jaw, plane, resting);

    assert.equal(fast.columns, ref.columns);
    assert.equal(fast.heights.length, ref.heights.length);
    for (let i: number = 0; i < ref.heights.length; ++i)
      assert.ok(
        Math.abs(fast.heights[i]! - ref.heights[i]!) <= 1e-12,
        `${jaw} cell ${i}: fast=${fast.heights[i]} vs ref=${ref.heights[i]}`,
      );
    // Positive control: the un-boxed 7x7 baseline evaluates every cell x 49 samples.
    assert.ok(
      refWallReads >= fastWallReads * minSpeedup,
      `${jaw}: expected >=${minSpeedup}x fewer wall queries (fast=${fastWallReads}, ref=${refWallReads})`,
    );
    assert.ok(refWallReads > 40_000, `${jaw}: baseline wall queries ${refWallReads}`);
  }
});

test.each([4, 8])("the lip and %i overlapping and missing crowns visit only their grid spans", (count) => {
  const { mouth } = HUMAN_TEST_FACES.middle;
  const point = ([x, y, z]: AutoMovieVector3Tuple) => ({ x, y, z });
  for (const jaw of ["upper", "lower"] as const) {
    const plane = mouth.stomion + (jaw === "upper" ? 20 : -20);
    const sample = mouth.teeth.find((tooth) => tooth.jaw === jaw && tooth.crown.kind === "molar")!;
    const teeth = Array.from({ length: count }, (_, i): IAutoMovieHumanToothPlacement => ({
      ...sample,
      neck: [mouth.front - 6 - 4 * (i >> 1), sample.neck[1] + i, i - 2],
      along: [0, 0, 1],
      out: i === count - 1 ? [0, 0, 1] : [1, 0, 0],
      crown: { ...sample.crown, ...(i === 1 && { missing: true }) },
    }));
    const probes = teeth.map(() => 0);
    const measured = teeth.map((tooth, i) => new Proxy(tooth, {
      get(target, prop, receiver) {
        if (prop === "along") ++probes[i]!;
        return Reflect.get(target, prop, receiver);
      },
    }));
    const fast = deriveHumanMouthRelief({
      mouth: { ...mouth, teeth: measured }, jaw, plane, resting: [], place: point, turn: point,
    });
    const visits = probes.slice();
    probes.fill(0);
    const reference = bruteForceRelief({ ...mouth, teeth: measured }, jaw, plane, []);
    assert.deepEqual(fast.heights, reference.heights);
    assert.equal(visits[1], 0);
    // The regular crowns are axis aligned. Allow two boundary samples on
    // each quarter-millimetre grid axis and two reads for the projection.
    const { width, depth } = sample.crown;
    const bound = 2 + (Math.ceil(width * 4) + 2) * (Math.ceil(depth * 4) + 2);
    for (let i = 0; i < count - 1; ++i) {
      if (i === 1) continue;
      assert.ok(visits[i]! <= bound, String(visits));
      assert.ok(probes[i]! > bound, String(probes));
    }
    // The parallel axes of the final crown require the entire grid.
    assert.ok(visits[count - 1]! > bound, String(visits));
  }
});
