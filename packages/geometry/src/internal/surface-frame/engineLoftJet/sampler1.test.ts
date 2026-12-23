import { AutoMovieGeometryViewAxis } from "../../../geometry/surface/AutoMovieGeometryViewAxis";
import { AutoMovieGeometryViewSection } from "../../../geometry/surface/AutoMovieGeometryViewSection";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  AutoMovieVector2Tuple,
  AutoMovieVector3Tuple,
  IAutoMovieGeometryError,
  IAutoMovieResult,
} from "@automovie/interface";

import { AutoMovieGeometryLoftChain } from "../../../geometry/loft/AutoMovieGeometryLoftChain";
import { AutoMovieGeometrySolidMeshWrite } from "../../../geometry/solid/AutoMovieGeometrySolidMeshWrite";

import { AutoMovieGeometryViewLoft } from "../../../geometry/loft/AutoMovieGeometryViewLoft";

import { gridSolidMesh } from "../../solid-chart-mesh/gridSolidMesh";
import { solidChainSurface } from "../../solid-join/solidChainSurface";
import { solidMeshCreate } from "../../solid-mesh/solidMeshCreate";
import { readMissingGeometryRefusal } from "../../test/engine/geometry/readMissingGeometryRefusal";
import { requireGeometryValue } from "../../test/engine/geometry/requireGeometryValue";
import type { ISurfaceJet1 } from "./ISurfaceJet1";
import { sampler } from "./sampler";
import { sampler1 } from "./sampler1";
import type { IAutoMovieGridSolidMeshGrid } from "../../../geometry/curve/IAutoMovieGridSolidMeshGrid";
import type { IAutoMovieLoftChain } from "../../../geometry/loft/IAutoMovieLoftChain";
import type { IAutoMovieSolidMesh } from "../../../geometry/solid/IAutoMovieSolidMesh";
import type { IAutoMovieViewLoft } from "../../../geometry/loft/IAutoMovieViewLoft";
import type { IAutoMovieLoftRelief } from "../../../geometry/loft/IAutoMovieLoftRelief";
import type { IAutoMovieLoftSurfaceJet } from "../../../geometry/loft/IAutoMovieLoftSurfaceJet";
import type { IAutoMovieSolidSurface } from "../../../geometry/solid/IAutoMovieSolidSurface";
import type { IAutoMovieViewAxis } from "../../../geometry/loft/IAutoMovieViewAxis";
import type { IAutoMovieViewAxisJet } from "../../../geometry/loft/IAutoMovieViewAxisJet";
import type { IAutoMovieViewPart } from "../../../geometry/loft/IAutoMovieViewPart";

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
          value: AutoMovieGeometryViewSection.ELLIPSE,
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
      axis: AutoMovieGeometryViewAxis.straight([0, 0, 0], [1, 0, 0], [0, 1, 0]),
      stations,
      front: { positive: outline("fp", 1), negative: outline("fn", -1) },
      side: { positive: outline("sp", 1), negative: outline("sn", -1) },
      fullness: { kind: "shoulder", shoulder },
      reliefs: [relief],
      order: 16,
      samples: 32,
    };
    const loft: IAutoMovieViewLoft.IResult = AutoMovieGeometryViewLoft.create(part);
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
    assert.ok(surface.jet1 !== undefined);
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

  test("sampler1 reads a retained cap owner.axis.jet once and matches sampler warnings and values", (): void => {
    const stations: number[] = [0, 10, 20, 30];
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
          value: sign * (station === 0 || station === 30 ? 0 : 12),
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
          value: AutoMovieGeometryViewSection.ELLIPSE,
        }),
      ),
    };
    const part: IAutoMovieViewPart = {
      name: "capsule",
      axis: AutoMovieGeometryViewAxis.straight([0, 0, 0], [1, 0, 0], [0, 1, 0]),
      stations,
      pole: "both",
      front: { positive: outline("fp", 1), negative: outline("fn", -1) },
      side: { positive: outline("sp", 1), negative: outline("sn", -1) },
      fullness: { kind: "shoulder", shoulder },
      order: 12,
      samples: 24,
    };
    const loft: IAutoMovieViewLoft.IResult = AutoMovieGeometryViewLoft.create(part);
    assert.ok(loft.chain !== null && loft.chain.pole?.source !== undefined);
    const poleSource: NonNullable<NonNullable<IAutoMovieLoftChain["pole"]>["source"]> =
      loft.chain.pole.source;
    const baseAxisJet: NonNullable<typeof poleSource.axis.jet> =
      poleSource.axis.jet!;
    const capStation: number = (poleSource.adjacent + poleSource.station) / 2;

    let fastAxisJetCalls: number = 0;
    const fastChain: IAutoMovieLoftChain = {
      ...loft.chain,
      pole: {
        ...loft.chain.pole,
        source: {
          ...poleSource,
          axis: {
            at: poleSource.axis.at,
            jet: (station: number): IAutoMovieViewAxisJet.IJet | null => {
              fastAxisJetCalls += 1;
              return baseAxisJet(station);
            },
          },
        },
      },
    };
    let fullAxisJetCalls: number = 0;
    const fullChain: IAutoMovieLoftChain = {
      ...loft.chain,
      pole: {
        ...loft.chain.pole,
        source: {
          ...poleSource,
          axis: {
            at: poleSource.axis.at,
            jet: (station: number): IAutoMovieViewAxisJet.IJet | null => {
              fullAxisJetCalls += 1;
              return baseAxisJet(station);
            },
          },
        },
      },
    };

    const fastPrepared: ReturnType<typeof sampler1> = sampler1(
      fastChain,
      capStation,
    );
    const fullPrepared: ReturnType<typeof sampler> = sampler(
      fullChain,
      capStation,
    );
    assert.equal(fastAxisJetCalls, 1);
    assert.equal(fullAxisJetCalls, 1);
    assert.equal(fastPrepared.success, true);
    assert.equal(fullPrepared.success, true);
    assert.deepEqual(fastPrepared.warnings, fullPrepared.warnings);
    if (!fastPrepared.success || !fullPrepared.success) return;

    for (const t of [0, 0.7, Math.PI, 5.1]) {
      const fastRead: IAutoMovieResult<
        ISurfaceJet1,
        IAutoMovieGeometryError,
        null
      > = fastPrepared.value(t);
      const fullRead: IAutoMovieResult<
        IAutoMovieLoftSurfaceJet,
        IAutoMovieGeometryError,
        null
      > = fullPrepared.value(t);
      assert.equal(fastRead.success, fullRead.success);
      assert.deepEqual(fastRead.warnings, fullRead.warnings);
      assert.ok(fastRead.success && fullRead.success);
      if (!fastRead.success || !fullRead.success) continue;
      for (const key of ["p", "s", "t"] as const)
        for (let k: number = 0; k < 3; ++k)
          assert.ok(
            Object.is(fastRead.value[key][k], fullRead.value[key][k]),
            `cap t=${t} ${key}[${k}]`,
          );
    }
  });

  test("gridSolidMesh preserves aliasing-surface scratch safety, trimmed classification, and singular rejection", (): void => {
    /** Evaluate a tapered wavy cylinder with varying tangents `(u, v)`. */
    function evalWavyCylinder(
      u: number,
      v: number,
    ): {
      p: AutoMovieVector3Tuple;
      u: AutoMovieVector3Tuple;
      v: AutoMovieVector3Tuple;
      uu: AutoMovieVector3Tuple;
      uv: AutoMovieVector3Tuple;
      vv: AutoMovieVector3Tuple;
    } {
      const r: number = 20 + 2.5 * Math.sin(0.05 * u) + 1.2 * Math.cos(2 * v);
      const ru: number = 2.5 * 0.05 * Math.cos(0.05 * u);
      const ruu: number = -2.5 * 0.0025 * Math.sin(0.05 * u);
      const rv: number = -2.4 * Math.sin(2 * v);
      const rvv: number = -4.8 * Math.cos(2 * v);
      const c: number = Math.cos(v);
      const s: number = Math.sin(v);
      return {
        p: [r * c, u, r * s],
        u: [ru * c, 1, ru * s],
        v: [rv * c - r * s, 0, rv * s + r * c],
        uu: [ruu * c, 0, ruu * s],
        uv: [-ru * s, 0, ru * c],
        vv: [
          (rvv - r) * c - 2 * rv * s,
          0,
          (rvv - r) * s + 2 * rv * c,
        ],
      };
    }

    const freshSurface: IAutoMovieSolidSurface = {
      name: "wavy.fresh",
      orientation: 1,
      period: 2 * Math.PI,
      domain: [0, 100],
      jet: (u: number, v: number): ReturnType<IAutoMovieSolidSurface["jet"]> => ({
        success: true,
        value: evalWavyCylinder(u, v),
      }),
    };

    // Aliasing surface mutates and returns the exact same vector arrays on every call.
    const sharedP: AutoMovieVector3Tuple = [0, 0, 0];
    const sharedU: AutoMovieVector3Tuple = [0, 0, 0];
    const sharedV: AutoMovieVector3Tuple = [0, 0, 0];
    const sharedUU: AutoMovieVector3Tuple = [0, 0, 0];
    const sharedUV: AutoMovieVector3Tuple = [0, 0, 0];
    const sharedVV: AutoMovieVector3Tuple = [0, 0, 0];
    const sharedJet: IAutoMovieSolidSurface.IJet = {
      p: sharedP,
      u: sharedU,
      v: sharedV,
      uu: sharedUU,
      uv: sharedUV,
      vv: sharedVV,
    };
    const aliasingSurface: IAutoMovieSolidSurface = {
      name: "wavy.fresh",
      orientation: 1,
      period: 2 * Math.PI,
      domain: [0, 100],
      jet: (u: number, v: number): ReturnType<IAutoMovieSolidSurface["jet"]> => {
        const next: ReturnType<typeof evalWavyCylinder> = evalWavyCylinder(u, v);
        for (let k: number = 0; k < 3; ++k) {
          sharedP[k] = next.p[k]!;
          sharedU[k] = next.u[k]!;
          sharedV[k] = next.v[k]!;
          sharedUU[k] = next.uu[k]!;
          sharedUV[k] = next.uv[k]!;
          sharedVV[k] = next.vv[k]!;
        }
        return { success: true, value: sharedJet };
      },
    };

    const stations: number[] = [0, 20, 40, 60, 80, 100];
    const phases: number[] = Array.from(
      { length: 12 },
      (_: unknown, k: number): number => (2 * Math.PI * k) / 12,
    );
    const holeChart: AutoMovieVector2Tuple[] = [
      [30, 0.7],
      [70, 0.7],
      [70, 2.3],
      [30, 2.3],
    ];

    function buildMeshAndLoop(
      surface: IAutoMovieSolidSurface,
    ): {
      readonly mesh: IAutoMovieSolidMesh.IMesh;
      readonly loops: IAutoMovieSolidMesh.ILoop[];
    } {
      const mesh: IAutoMovieSolidMesh.IMesh = solidMeshCreate();
      const owner: number = AutoMovieGeometrySolidMeshWrite.owner(mesh, surface);
      const vertices: number[] = holeChart.map(
        ([u, v]: AutoMovieVector2Tuple): number => {
          const j: IAutoMovieSolidSurface.IJet = requireGeometryValue(
            surface.jet(u, v),
          );
          return AutoMovieGeometrySolidMeshWrite.vertex(
            mesh,
            [j.p[0], j.p[1], j.p[2]],
            owner,
            u,
            v,
          );
        },
      );
      return {
        mesh,
        loops: [{ kind: "hole", vertices, chart: holeChart }],
      };
    }

    const freshCase: ReturnType<typeof buildMeshAndLoop> =
      buildMeshAndLoop(freshSurface);
    const aliasCase: ReturnType<typeof buildMeshAndLoop> =
      buildMeshAndLoop(aliasingSurface);
    const freshGrid: IAutoMovieGridSolidMeshGrid | null = requireGeometryValue(
      gridSolidMesh(freshCase.mesh, {
        surface: freshSurface,
        stations,
        phases,
        loops: freshCase.loops,
      }),
    );
    const aliasGrid: IAutoMovieGridSolidMeshGrid | null = requireGeometryValue(
      gridSolidMesh(aliasCase.mesh, {
        surface: aliasingSurface,
        stations,
        phases,
        loops: aliasCase.loops,
      }),
    );
    assert.ok(freshGrid !== null && aliasGrid !== null);
    assert.ok(freshGrid.boundary.length > 0, "expected nonempty trimmed boundary");
    assert.ok(
      freshGrid.full.length < 2 * (stations.length - 1) * phases.length,
      "expected hole loop to trim cells from the grid",
    );
    assert.ok(Object.is(aliasGrid.metric, freshGrid.metric));
    assert.deepEqual(aliasGrid.boundary, freshGrid.boundary);
    assert.deepEqual(aliasGrid.full, freshGrid.full);
    assert.deepEqual(aliasGrid.interior, freshGrid.interior);
    assert.deepEqual(
      [...aliasGrid.samples.entries()],
      [...freshGrid.samples.entries()],
    );

    // Production gridSolidMesh must reject both parallel and vanished tangents.
    const expectedReason: string =
      "face grid needs regular representable chart jets; a contracted pole needs its closure owner";
    for (const bad of [
      { u: [1, 0, 0] as AutoMovieVector3Tuple, v: [2, 0, 0] as AutoMovieVector3Tuple },
      { u: [0, 0, 0] as AutoMovieVector3Tuple, v: [0, 1, 0] as AutoMovieVector3Tuple },
    ]) {
      const singularSurface: IAutoMovieSolidSurface = {
        name: "singular",
        orientation: 1,
        period: 2 * Math.PI,
        domain: [0, 100],
        jet: (u: number, v: number): ReturnType<IAutoMovieSolidSurface["jet"]> => {
          const base: ReturnType<typeof evalWavyCylinder> = evalWavyCylinder(u, v);
          return {
            success: true,
            value: u === 40 && v === phases[2] ? { ...base, u: bad.u, v: bad.v } : base,
          };
        },
      };
      const singularMesh: IAutoMovieSolidMesh.IMesh = solidMeshCreate();
      assert.equal(
        readMissingGeometryRefusal(
          gridSolidMesh(singularMesh, {
            surface: singularSurface,
            stations,
            phases,
            loops: [],
          }),
        ),
        expectedReason,
      );
    }
  });

  test("AutoMovieGeometryLoftChain.ring samples 48 phases on D0 with exactly 1 axis.at and 0 axis.jet calls", (): void => {
    const stations: number[] = [0, 50, 100];
    const outlineOf = (tag: string, value: number): {
      knots: { site: string; station: number; value: number }[];
    } => ({
      knots: stations.map(
        (
          station: number,
          i: number,
        ): { site: string; station: number; value: number } => ({
          site: `${tag}.${i}`,
          station,
          value,
        }),
      ),
    });
    const baseAxis: IAutoMovieViewAxis.IAxis = AutoMovieGeometryViewAxis.straight(
      [0, 0, 0],
      [0, 1, 0],
      [1, 0, 0],
    );
    let atCalls: number = 0;
    let jetCalls: number = 0;
    const countedAxis: IAutoMovieViewAxis.IAxis = {
      at(station: number): ReturnType<typeof baseAxis.at> {
        atCalls += 1;
        return baseAxis.at(station);
      },
      jet(
        station: number,
        parameter?: Parameters<NonNullable<IAutoMovieViewAxis.IAxis["jet"]>>[1],
      ): IAutoMovieViewAxisJet.IJet | null {
        jetCalls += 1;
        return baseAxis.jet!(station, parameter);
      },
    };
    const loft: IAutoMovieViewLoft.IResult = AutoMovieGeometryViewLoft.create({
      name: "ring.workcount",
      axis: countedAxis,
      stations,
      front: { positive: outlineOf("fp", 12), negative: outlineOf("fn", -12) },
      side: { positive: outlineOf("sp", 10), negative: outlineOf("sn", -10) },
      fullness: {
        kind: "shoulder",
        shoulder: outlineOf("s", AutoMovieGeometryViewSection.ELLIPSE),
      },
      order: 12,
      samples: 24,
    });
    assert.ok(loft.chain !== null);
    const phases: number[] = Array.from(
      { length: 48 },
      (_: unknown, k: number): number => (2 * Math.PI * k) / 48,
    );
    atCalls = 0;
    jetCalls = 0;
    const ring: AutoMovieVector3Tuple[] = requireGeometryValue(
      AutoMovieGeometryLoftChain.ring(loft.chain, 35, phases),
    );
    assert.equal(ring.length, 48);
    assert.equal(atCalls, 1);
    assert.equal(jetCalls, 0);
  });
});
