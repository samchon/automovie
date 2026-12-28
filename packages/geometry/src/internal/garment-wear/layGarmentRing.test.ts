import assert from "node:assert/strict";
import { test } from "vitest";

import { cosBinary64 } from "../binary64/binary64Operations/cosBinary64";
import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import { sinBinary64 } from "../binary64/binary64Operations/sinBinary64";
import { GARMENT_LANES } from "./GARMENT_LANES";
import type { IGarmentStrip } from "./IGarmentStrip";
import { layGarmentRing } from "./layGarmentRing";
import { prepareGarmentRing } from "./prepareGarmentRing";
import { readGarmentRow } from "./readGarmentRow";
import { spanGarmentStrip } from "./spanGarmentStrip";

test("two pieces that meet at a level go round it once, though their levels there are rounded apart", (): void => {
  const radius: number = 0.15;
  const half: number = 0.52;
  const sides: number = 16;
  const ring = prepareGarmentRing({
    points: Array.from({ length: 48 }, (_, i) => {
      const turn: number = (2 * Math.PI * i) / 48;
      return { x: radius * cosBinary64(turn), y: 0, z: radius * sinBinary64(turn) };
    }),
    line: [{ x: 0, y: 0, z: 0 }, { x: 0, y: 1, z: 0 }],
    front: { x: 0, y: 0, z: 1 },
  })!;
  /** A piece whose lower and upper edge lie at two levels, its draw vertices counted from a first one. */
  const piece = (id: string, first: number, edges: readonly [number, number]): IGarmentStrip => {
    const draws: number[] = Array.from({ length: 2 * (sides + 1) }, (_, i) => first + i);
    const levels = new Map(draws.map((draw, i) => [draw, edges[Math.floor(i / (sides + 1))]!]));
    const ways = new Map(draws.map((draw, i) => [draw, half * ((2 * (i % (sides + 1))) / sides - 1)]));
    const faces: number[] = Array.from({ length: sides }, (_, i) =>
      [i, i + 1, i + sides + 2, i, i + sides + 2, i + sides + 1].map((row) => first + row)).flat();
    return {
      id, layer: 0, azimuth: Math.PI / 2, draws, levels, ways,
      ...spanGarmentStrip({ draws, levels, ways }, faces, (level) => readGarmentRow(level, 0, 0.5, 2), 3),
    };
  };
  const strips: IGarmentStrip[] = [
    piece("lower", 0, [0, 0.5 + Number.EPSILON / 2]),
    piece("upper", 2 * (sides + 1), [0.5, 1]),
  ];
  assert.ok(strips[0]!.levels.get(sides + 1)! > 0.5);
  const laid = layGarmentRing({
    ring, strips, low: 0, step: 0.5, seat: 0, seams: [], laps: new Map(), gap: 0.002, apart: 0.001,
    sections: Array.from({ length: 3 }, () => ({ centre: [0, 0] as const, radii: new Float64Array(GARMENT_LANES).fill(radius) })),
  });
  // One turn of 1.04 m.
  for (const [draw, { x, z }] of laid) {
    const out: number = hypotBinary64(x, z);
    assert.ok(Math.abs(out - half / Math.PI) < 0.001, `${draw}: ${out}`);
  }
});
