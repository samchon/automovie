import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieGeometryError,
  IAutoMovieGridSolidMeshGrid,
  IAutoMovieLoftChain,
  IAutoMovieLoftRelief,
  IAutoMovieLoftSurfaceJet,
  IAutoMovieResult,
  IAutoMovieSolidMesh,
  IAutoMovieSolidSurface,
  IAutoMovieViewLoft,
  IAutoMovieViewPart,
} from "@automovie/interface";

import { AutoMovieCoreViewAxis } from "../../../geometry/AutoMovieCoreViewAxis";
import { AutoMovieCoreViewLoft } from "../../../geometry/AutoMovieCoreViewLoft";
import { AutoMovieCoreViewSection } from "../../../geometry/AutoMovieCoreViewSection";
import { gridSolidMesh } from "../../solid-chart-mesh/gridSolidMesh";
import { solidChainSurface } from "../../solid-join/solidChainSurface";
import { solidSurfaceJet1 } from "../../solid-join/solidSurfaceJet1";
import { solidMeshCreate } from "../../solid-mesh/solidMeshCreate";
import { requireGeometryValue } from "../../test/engine/geometry/requireGeometryValue";
import type { ISurfaceJet1 } from "./ISurfaceJet1";
import { sampler } from "./sampler";
import { sampler1 } from "./sampler1";

describe("engineLoftJet sampler1 and gridSolidMesh parity", (): void => {
  /** Build a synthetic lofted chain with reliefs to exercise native and bearing paths. */
  function createReliefChain(): IAutoMovieLoftChain {
    const stations: number[] = [0, 25, 50, 75, 100];
    const outline = (
      tag: string,
      sign: 1 | -1,
    ): IAutoMovieViewPart.IOutline => ({
      knots: stations.map(
        (
          station: number,
          i: number,
        ): IAutoMovieViewPart.IOutline["knots"][number] => ({
          site: `${tag}.${i}`,
          station,
          value: sign * (24 + 3 * Math.sin((Math.PI * station) / 100)),
        }),
      ),
    });
    const shoulder: IAutoMovieViewPart.IOutline = {
      knots: stations.map(
        (
          station: number,
          i: number,
        ): IAutoMovieViewPart.IOutline["knots"][number] => ({
          site: `s.${i}`,
          station,
          value: AutoMovieCoreViewSection.ELLIPSE,
        }),
      ),
    };
    const relief: IAutoMovieLoftRelief = {
      name: "cheek.bearing",
      stations: { start: 10, end: 90 },
      phases: { start: 0.2, end: 2.4 },
      axis: [1, 0, 0],
      turn: [0, 0, 1],
      rows: 7,
      columns: 7,
      heights: Array.from(
        { length: 49 },
        (_: unknown, index: number): number => (index === 24 ? 3.5 : 0.2),
      ),
      bearing: {
        turn: Array.from(
          { length: 49 },
          (_: unknown, index: number): number => 0.15 + 0.01 * (index % 7),
        ),
        tilt: Array.from(
          { length: 49 },
          (_: unknown, index: number): number =>
            -0.08 + 0.01 * Math.floor(index / 7),
        ),
      },
    };
    const part: IAutoMovieViewPart = {
      name: "barrel",
      axis: AutoMovieCoreViewAxis.straight([0, 0, 0], [1, 0, 0], [0, 1, 0]),
      stations,
      front: { positive: outline("fp", 1), negative: outline("fn", -1) },
      side: { positive: outline("sp", 1), negative: outline("sn", -1) },
      fullness: { kind: "shoulder", shoulder },
      reliefs: [relief],
      order: 16,
      samples: 32,
    };
    const loft: IAutoMovieViewLoft.IResult = AutoMovieCoreViewLoft.create(part);
    assert.ok(loft.chain !== null);
    return loft.chain;
  }

  test("sampler1 matches sampler bitwise on (p, s, t) across wall stations and phases", (): void => {
    const chain: IAutoMovieLoftChain = createReliefChain();
    for (const s of [0, 18.5, 50, 72.25, 100]) {
      const fullRead: (
        t: number,
      ) => IAutoMovieResult<
        IAutoMovieLoftSurfaceJet,
        IAutoMovieGeometryError,
        null
      > = requireGeometryValue(sampler(chain, s));
      const fastRead: (
        t: number,
      ) => IAutoMovieResult<ISurfaceJet1, IAutoMovieGeometryError, null> =
        requireGeometryValue(sampler1(chain, s));
      for (const t of [0, 0.4, 1.3, Math.PI, 4.9, 6.1]) {
        const full: IAutoMovieLoftSurfaceJet = requireGeometryValue(
          fullRead(t),
        );
        const fast: ISurfaceJet1 = requireGeometryValue(fastRead(t));
        for (const key of ["p", "s", "t"] as const)
          for (let k: number = 0; k < 3; ++k)
            assert.ok(
              Object.is(fast[key][k], full[key][k]),
              `s=${s} t=${t} ${key}[${k}]`,
            );
      }
    }
  });

  test("gridSolidMesh with registered jet1 matches fallback surface.jet bit-identically", (): void => {
    const chain: IAutoMovieLoftChain = createReliefChain();
    const surface: IAutoMovieSolidSurface = requireGeometryValue(
      solidChainSurface(chain),
    );
    assert.ok(solidSurfaceJet1.get(surface) !== undefined);
    let fallbackJetCalls: number = 0;
    const unregistered: IAutoMovieSolidSurface = {
      name: surface.name,
      orientation: surface.orientation,
      domain: surface.domain,
      period: surface.period,
      jet: (u: number, v: number): ReturnType<IAutoMovieSolidSurface["jet"]> => {
        fallbackJetCalls += 1;
        return surface.jet(u, v);
      },
    };
    const stations: number[] = [0, 20, 40, 60, 80, 100];
    const phases: number[] = Array.from(
      { length: 16 },
      (_: unknown, k: number): number => (2 * Math.PI * k) / 16,
    );
    const fastMesh: IAutoMovieSolidMesh.IMesh = solidMeshCreate();
    const refMesh: IAutoMovieSolidMesh.IMesh = solidMeshCreate();
    const fastGrid: IAutoMovieGridSolidMeshGrid | null = requireGeometryValue(
      gridSolidMesh(fastMesh, { surface, stations, phases, loops: [] }),
    );
    const refGrid: IAutoMovieGridSolidMeshGrid | null = requireGeometryValue(
      gridSolidMesh(refMesh, {
        surface: unregistered,
        stations,
        phases,
        loops: [],
      }),
    );
    assert.ok(fastGrid !== null && refGrid !== null);
    assert.equal(fallbackJetCalls, stations.length * phases.length);
    assert.ok(Object.is(fastGrid.metric, refGrid.metric));
    assert.deepEqual(fastGrid.full, refGrid.full);
    assert.deepEqual(fastGrid.interior, refGrid.interior);
    assert.deepEqual([...fastGrid.samples.entries()], [...refGrid.samples.entries()]);
  });
});
