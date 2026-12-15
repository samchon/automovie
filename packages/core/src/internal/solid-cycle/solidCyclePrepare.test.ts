import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { requireGeometryValue } from "../test/engine/geometry/requireGeometryValue";
import { solidCyclePrepare } from "./solidCyclePrepare";
import { solidCycleRead } from "./solidCycleRead";

describe("solidCyclePrepare", () => {
  test("answers every point as the unprepared reading does", () => {
    const along: NonNullable<Parameters<typeof solidCyclePrepare>[0]["along"]> =
      (v: number) => ({ success: true, value: 1 + (v * v) / 2 });
    const cycles = [
      { kind: "hole" as const, chart: [[1, 1], [2, 1], [2, 2], [1, 2]] as [number, number][] },
      { kind: "island" as const, chart: [[1, 1], [2, 1], [2, 2], [1, 2]] as [number, number][] },
      { kind: "start" as const, chart: [[1, 0], [3, 2], [9, 4]] as [number, number][], along },
      { kind: "end" as const, chart: [[1, 0], [1, 2], [1, 4]] as [number, number][] },
    ];
    for (const cycle of cycles)
      for (const period of [6, undefined]) {
        const kept = requireGeometryValue(solidCyclePrepare(cycle, period));
        for (let u: number = -0.5; u <= 3; u += 0.25)
          for (let v: number = -7; v <= 13; v += 0.75)
            assert.equal(requireGeometryValue(kept(u, v)), requireGeometryValue(solidCycleRead(cycle, u, v, period)), `${cycle.kind} ${period} ${u} ${v}`);
      }
  });

  test("matches unprepared reading on wide-span periodic wraps, empty charts and u-bound edges", (): void => {
    const along: NonNullable<Parameters<typeof solidCyclePrepare>[0]["along"]> =
      (v: number) => ({ success: true, value: 1 + (v * v) / 2 });
    const cycles = [
      { kind: "hole" as const, chart: [[1, 1], [2, 1], [2, 2], [1, 2]] as [number, number][] },
      { kind: "island" as const, chart: [[1, 1], [2, 1], [2, 2], [1, 2]] as [number, number][] },
      { kind: "start" as const, chart: [[1, 0], [3, 2], [9, 4]] as [number, number][], along },
      { kind: "end" as const, chart: [[1, 0], [1, 2], [1, 4]] as [number, number][] },
      {
        kind: "island" as const,
        chart: [
          [1, 0.5],
          [2, 0.5],
          [2, 7.2],
          [1, 7.2],
        ] as [number, number][],
      },
      { kind: "hole" as const, chart: [] as [number, number][] },
    ];
    for (const cycle of cycles)
      for (const period of [6, undefined]) {
        const kept: (u: number, v: number) => ReturnType<typeof solidCycleRead> =
          requireGeometryValue(solidCyclePrepare(cycle, period));
        for (const u of [-0.5, 0.999999999, 1, 1.5, 2, 2.000000001, 3])
          for (const v of [-7, 0.5, 1, 1.5, 2, 6.5, 7.2, 13])
            assert.equal(
              requireGeometryValue(kept(u, v)),
              requireGeometryValue(solidCycleRead(cycle, u, v, period)),
              `${cycle.kind} ${period} ${u} ${v}`,
            );
      }
  });
});
