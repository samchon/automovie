import * as AutoMovieGeometrySolidCycleOperations from "../../operations/AutoMovieGeometrySolidCycleOperations";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieGeometryError, IAutoMovieResult } from "@automovie/interface";

import { solidBodyMergeAtlas } from "../solid-body/solidBodyMergeAtlas";
import { requireGeometryValue } from "../test/engine/geometry/requireGeometryValue";
import type { IAutoMovieSolidBody } from "../../geometry/solid/IAutoMovieSolidBody";
import type { IAutoMovieSolidSurface } from "../../geometry/solid/IAutoMovieSolidSurface";

const solidCyclePrepare = AutoMovieGeometrySolidCycleOperations.solidCyclePrepare;
const solidCycleRead = AutoMovieGeometrySolidCycleOperations.solidCycleRead;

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

  test("hoists solidCycleOn preparation out of returned kept closures in solidCyclePrepare and solidBodyMergeAtlas", (): void => {
    let prepareAlongCalls: number = 0;
    const alongForPrepare = (
      v: number,
    ): IAutoMovieResult<number, IAutoMovieGeometryError, null> => {
      prepareAlongCalls += 1;
      return { success: true, value: 1 + (v * v) / 2 };
    };
    const startCycle: {
      readonly kind: "start";
      readonly chart: [number, number][];
      readonly along: typeof alongForPrepare;
    } = {
      kind: "start",
      chart: [
        [1, 0],
        [3, 2],
        [9, 4],
      ],
      along: alongForPrepare,
    };
    const keptFn: (u: number, v: number) => ReturnType<typeof solidCycleRead> =
      requireGeometryValue(solidCyclePrepare(startCycle, 6));
    // All 3 edges checked during prepare (3 * 2 = 6 calls), zero during queries.
    assert.equal(prepareAlongCalls, 6);
    prepareAlongCalls = 0;
    for (let i: number = 0; i < 20; ++i) {
      const u: number = 0.5 + 0.15 * i;
      requireGeometryValue(keptFn(u, 1));
    }
    assert.equal(prepareAlongCalls, 20);

    let atlasAlongCalls: number = 0;
    const alongForAtlas = (
      v: number,
    ): IAutoMovieResult<number, IAutoMovieGeometryError, null> => {
      atlasAlongCalls += 1;
      return { success: true, value: 1 + (v * v) / 2 };
    };
    const dummySurface: IAutoMovieSolidSurface = {
      name: "plane",
      orientation: 1,
      period: 6,
      domain: [0, 12],
      jet: (): ReturnType<IAutoMovieSolidSurface["jet"]> => ({
        success: true,
        value: {
          p: [0, 0, 0],
          u: [1, 0, 0],
          v: [0, 1, 0],
          uu: [0, 0, 0],
          uv: [0, 0, 0],
          vv: [0, 0, 0],
        },
      }),
    };
    const body: IAutoMovieSolidBody.IBody = {
      name: "atlas-prep-check",
      faces: [
        {
          surface: dummySurface,
          stations: [0, 12],
          phases: [0, 2, 4],
          cycles: [
            {
              kind: "start",
              vertices: [0, 1, 2],
              chart: [
                [1, 0],
                [3, 2],
                [9, 4],
              ],
              neighbours: [
                { face: 0, from: [1, 0], to: [3, 2] },
                { face: 0, from: [3, 2], to: [9, 4] },
                { face: 0, from: [9, 4], to: [1, 0] },
              ],
              along: alongForAtlas,
            },
          ],
        },
      ],
      mesh: { positions: [], coordinates: [], indices: [], owners: [] },
      blends: [],
    };
    const { atlas }: IAutoMovieSolidBody.IAtlasResult =
      solidBodyMergeAtlas(body);
    assert.equal(atlasAlongCalls, 0);
    for (let i: number = 0; i < 20; ++i) {
      const u: number = 0.5 + 0.15 * i;
      requireGeometryValue(atlas.kept(0, u, 1));
    }
    // Lazy edge memoization: 2 calls for one solidCycleOn(edge 0) + 20 query curve(v) reads.
    assert.equal(atlasAlongCalls, 22);
  });
});
