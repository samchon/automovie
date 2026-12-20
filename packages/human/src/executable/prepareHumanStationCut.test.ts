import assert from "node:assert/strict";

import type { IAutoMovieHumanSharedSkeleton } from "@automovie/interface";
import { test } from "vitest";

import { calibrateHumanStationTube } from "./calibrateHumanStationTube";
import { prepareHumanStationCut } from "./prepareHumanStationCut";

test("an oblique station follows the labelled digit and retains faces through a vertex ring", (): void => {
  const positions: number[] = [];
  const indices: number[] = [];
  for (const offset of [0, 4]) {
    const first: number = positions.length / 3;
    for (const t of [-1, 0, 1])
      for (const [x, y] of [[1, 0], [0, 1], [-1, 0], [0, -1]] as const)
        positions.push(t + y, t - y, x + offset);
    for (let row: number = 0; row < 2; ++row)
      for (let i: number = 0; i < 4; ++i) {
        const a: number = first + 4 * row + i;
        const b: number = first + 4 * row + (i + 1) % 4;
        indices.push(a, b, a + 4, b, b + 4, a + 4);
      }
  }
  const station: IAutoMovieHumanSharedSkeleton.IStation = {
    id: "tip", position: { x: 0, y: 0, z: 0 }, tangent: { x: Math.SQRT1_2, y: Math.SQRT1_2, z: 0 },
    transverse: { x: 0, y: 0, z: 1 }, joints: [], helpers: [],
  };
  const cut: ReturnType<typeof prepareHumanStationCut> = prepareHumanStationCut({ positions, indices });
  const region: Set<number> = new Set([17, 19, 21, 23]);
  const result: ReturnType<typeof cut> = cut(station, 19, region);
  assert.deepEqual(result.faces, [19, 21, 23, 17]);
  assert.deepEqual(result.points.map(({ x }): number => x), [4, 3, 4, 5]);
  assert.throws(() => cut(station, 1, region), /mixed/);
  assert.throws(() => cut(station, 19, new Set([19])), /mixed/);
  assert.throws(() => cut(station, 18, region), /missing/);
  const line: IAutoMovieHumanSharedSkeleton.ILine = {
    id: "digit", region: "finger", side: "left", stations: [
      station, { ...station, id: "end", position: { x: 1, y: 1, z: 0 } },
    ],
  };
  const surveys = new Map([
    ["tip", { region, phases: [19, 21, 23, 17] }],
    ["end", { region: new Set([25, 27, 29, 31]), phases: [27, 29, 31, 25] }],
  ]);
  const tube: ReturnType<typeof calibrateHumanStationTube> = calibrateHumanStationTube({ positions, indices }, line, surveys, 1);
  assert.equal(tube.cage.faces.length, 4);
  assert.equal(tube.table.quads.length, 4 * 4 * 4);
  assert.equal(tube.table.semanticLoops.tip!.length, 8);
  const original: Float64Array = tube.evaluate(tube.cage.positions);
  const scaled: Float64Array = tube.evaluate(tube.cage.positions.map((x: number): number => 2 * x));
  assert.deepEqual(scaled, original.map((x: number): number => 2 * x));
  surveys.set("tip", { region, phases: [19, 23, 21, 17] });
  assert.throws(() => calibrateHumanStationTube({ positions, indices }, line, surveys, 1), /reversed/);
});
