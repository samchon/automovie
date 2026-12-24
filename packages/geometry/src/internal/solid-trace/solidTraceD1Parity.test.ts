import * as AutoMovieGeometryLoftSectionNativeOperations from "../../operations/AutoMovieGeometryLoftSectionNativeOperations";
import * as AutoMovieGeometrySolidMeshOperations from "../../operations/AutoMovieGeometrySolidMeshOperations";
import { AutoMovieGeometryViewAxis } from "../../geometry/surface/AutoMovieGeometryViewAxis";
import { AutoMovieGeometryViewSection } from "../../geometry/surface/AutoMovieGeometryViewSection";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  AutoMovieVector2Tuple,
  AutoMovieVector3Tuple,
  IAutoMovieResult,
  IAutoMovieGeometryError,
} from "@automovie/interface";

import type { AutoMovieGeometrySolidTraceSolve } from "../../geometry/solid/AutoMovieGeometrySolidTraceSolve";
import { AutoMovieGeometrySolidMeshWrite } from "../../geometry/solid/AutoMovieGeometrySolidMeshWrite";

import { AutoMovieGeometryViewChain } from "../../geometry/surface/AutoMovieGeometryViewChain";
import { AutoMovieGeometryViewLoft } from "../../geometry/loft/AutoMovieGeometryViewLoft";

import type { IChainFieldInput1 } from "../conic/engineViewChain/IChainFieldInput1";
import { controls } from "../loft/engineLoftSectionNative/controls";

import { controls1 } from "../loft/engineLoftSectionNative/controls1";
import { valued } from "../loft/engineLoftSectionNative/valued";
import { solidBodyMergeReverses } from "../solid-body/solidBodyMergeReverses";
import { gridSolidMesh } from "../solid-chart-mesh/gridSolidMesh";
import { probeSolidMeshCorridor } from "../solid-chart-mesh/probeSolidMeshCorridor";
import { createConstructionSeedsNearest } from "../solid-construction/createConstructionSeedsNearest";
import type { ISolidSurfaceJet1 } from "../solid-join/ISolidSurfaceJet1";
import { solidJoinCompose } from "../solid-join/solidJoinCompose";
import { solidMeshCreate } from "../solid-mesh/solidMeshCreate";

import { solidMeshWriteOutward } from "../solid-mesh/solidMeshWriteOutward";
import { solidRailExplain } from "../solid-rail/solidRailExplain";
import { solidTrimCreate } from "../solid-rail/solidTrimCreate";
import { requireGeometryValue } from "../test/engine/geometry/requireGeometryValue";
import { solidIntersectionTraceCreate } from "./solidIntersectionTraceCreate";
import { solidTraceSolveSolveOn } from "./solidTraceSolveSolveOn";
import type { IAutoMovieSolidTraceLaw } from "../../geometry/solid/IAutoMovieSolidTraceLaw";
import type { IAutoMovieLoftViewRead } from "../../geometry/loft/IAutoMovieLoftViewRead";
import type { IAutoMovieSolidMesh } from "../../geometry/solid/IAutoMovieSolidMesh";
import type { IAutoMovieSolidMeshConstraints } from "../../geometry/solid/IAutoMovieSolidMeshConstraints";
import type { IAutoMovieViewChain } from "../../geometry/loft/IAutoMovieViewChain";
import type { IAutoMovieViewLoft } from "../../geometry/loft/IAutoMovieViewLoft";
import type { IAutoMovieViewSectionField } from "../../geometry/loft/IAutoMovieViewSectionField";
import type { IAutoMovieSolidAtlas } from "../../geometry/solid/IAutoMovieSolidAtlas";
import type { IAutoMovieSolidIntersection } from "../../geometry/solid/IAutoMovieSolidIntersection";
import type { IAutoMovieSolidJoin } from "../../geometry/solid/IAutoMovieSolidJoin";
import type { IAutoMovieSolidRail } from "../../geometry/solid/IAutoMovieSolidRail";
import type { IAutoMovieSolidSurface } from "../../geometry/solid/IAutoMovieSolidSurface";
import type { IAutoMovieSolidTrim } from "../../geometry/solid/IAutoMovieSolidTrim";
import type { IAutoMovieViewAxis } from "../../geometry/loft/IAutoMovieViewAxis";
import type { IAutoMovieViewAxisJet } from "../../geometry/loft/IAutoMovieViewAxisJet";

const controls0 = AutoMovieGeometryLoftSectionNativeOperations.controls0;
const solidMeshTessellatePoint = AutoMovieGeometrySolidMeshOperations.solidMeshTessellatePoint;

function cylinderSurface(
  name: string,
  origin: [number, number, number],
  uAxis: [number, number, number],
  vAxis: [number, number, number],
  radius: number,
): IAutoMovieSolidSurface {
  const stations: number[] = [-20, 0, 20];
  const makeOutline = (tag: string, value: number): {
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
  const loft: IAutoMovieViewLoft.IResult = AutoMovieGeometryViewLoft.create({
    name,
    axis: AutoMovieGeometryViewAxis.straight(origin, uAxis, vAxis),
    stations,
    front: {
      positive: makeOutline("fp", radius),
      negative: makeOutline("fn", -radius),
    },
    side: {
      positive: makeOutline("sp", radius),
      negative: makeOutline("sn", -radius),
    },
    fullness: {
      kind: "shoulder",
      shoulder: makeOutline("s", AutoMovieGeometryViewSection.ELLIPSE),
    },
    order: 12,
    samples: 24,
  });
  assert.ok(loft.surface !== null);
  return loft.surface;
}

describe("solid trace D1 and corridor pruning parity", (): void => {
  test("solidTraceSolveSolveOn D1 fast path matches D2 observation path bitwise", (): void => {
    const hostSurface: IAutoMovieSolidSurface = cylinderSurface(
      "host",
      [0, 0, 0],
      [1, 0, 0],
      [0, 1, 0],
      10,
    );
    const partSurface: IAutoMovieSolidSurface = cylinderSurface(
      "part",
      [0, 0, 0],
      [0, 0, 1],
      [0, 1, 0],
      5,
    );
    const atlas: IAutoMovieSolidAtlas = {
      name: "host-atlas",
      faces: [hostSurface],
      kept: (): { success: true; value: boolean } => ({
        success: true,
        value: true,
      }),
      across: (): { success: true; value: null } => ({
        success: true,
        value: null,
      }),
    };
    const law: IAutoMovieSolidTraceLaw.ILaw = {
      g: (_p: readonly [number, number, number], phi: number, t: number): number =>
        phi - t,
      grad: (): [[number, number, number], number] => [[0, 0, 0], 1],
      gt: (): number => -1,
      extra: (): number => 0,
      angle: (p: readonly [number, number, number]): number =>
        Math.atan2(p[2], p[0]),
    };
    const t: number = 0.6;
    const guess: [number, number, number, number] = [9.0, 0.55, 4.0, 0.3];
    const fast: IAutoMovieSolidIntersection.IPoint | null =
      solidTraceSolveSolveOn(partSurface, atlas, law, t, guess, 1e-8, 0, {
        left: 2,
      });
    const observation: AutoMovieGeometrySolidTraceSolve.IObservation = {
      failure: null,
      trial: null,
      meeting: null,
      step: null,
    };
    const observed: IAutoMovieSolidIntersection.IPoint | null =
      solidTraceSolveSolveOn(
        partSurface,
        atlas,
        law,
        t,
        guess,
        1e-8,
        0,
        { left: 2 },
        observation,
      );
    assert.ok(fast !== null && observed !== null);
    assert.ok(Object.is(fast.s, observed.s));
    assert.ok(Object.is(fast.phi, observed.phi));
    assert.ok(Object.is(fast.y, observed.y));
    assert.ok(Object.is(fast.theta, observed.theta));
    assert.ok(Object.is(fast.angle, observed.angle));
    for (let k: number = 0; k < 3; ++k) {
      assert.ok(Object.is(fast.point[k], observed.point[k]));
      assert.ok(Object.is(fast.tangent[k], observed.tangent[k]));
      assert.ok(Object.is(fast.second[k], observed.second[k]));
    }
    for (let k: number = 0; k < 4; ++k) {
      assert.ok(Object.is(fast.rate[k], observed.rate[k]));
      assert.ok(Object.is(fast.rate2[k], observed.rate2[k]));
    }

    assert.equal(
      requireGeometryValue(solidBodyMergeReverses(hostSurface, 10, 4, 8)).reversed,
      false,
    );
  });

  test("probeSolidMeshCorridor preserves exact clearance and witness across periodic edges", (): void => {
    const period: number = 2 * Math.PI;
    const vertices: Map<number, Readonly<AutoMovieVector2Tuple>> = new Map([
      [0, [0, 0]],
      [1, [10, 0]],
      [2, [10, 2]],
      [3, [0, 2]],
      [4, [4, 0.5]],
      [5, [6, 0.5]],
      [6, [6, 1.5]],
      [7, [4, 1.5]],
    ]);
    const edges: IAutoMovieSolidMeshConstraints.ISegment[] = [
      { a: 0, b: 1, turn: 0 },
      { a: 1, b: 2, turn: 0 },
      { a: 2, b: 3, turn: 0 },
      { a: 3, b: 0, turn: 0 },
      { a: 4, b: 5, turn: 0 },
      { a: 5, b: 6, turn: 0 },
      { a: 6, b: 7, turn: 0 },
      { a: 7, b: 4, turn: 0 },
    ];
    const probe: Readonly<AutoMovieVector2Tuple> | null = requireGeometryValue(
      probeSolidMeshCorridor(vertices, edges, edges[0]!, period),
    );
    assert.ok(probe !== null);
    assert.equal(probe[0], 5);
    assert.ok(probe[1] > 0 && probe[1] < 0.5);
  });

  test("controls0 and controls1 match valued/controls bitwise and arc trace succeeds on D1", (): void => {
    const values: IAutoMovieLoftViewRead.IValues = {
      extents: [12, 10, 11, 9],
      shoulders: [0.55, 0.52, 0.58, 0.54],
      touch: [0.2, -0.1, 0.15, -0.05],
      pieces: [[[6, 7, 2.2, 0.55]], [], [[-5, -6, -0.9, 0.51]], []],
    };
    const fast0: IAutoMovieViewChain.IInput = requireGeometryValue(
      controls0(values),
    );
    const ref0: IAutoMovieViewChain.IInput = AutoMovieGeometryViewChain.primal(
      requireGeometryValue(valued(values)),
    );
    assert.deepEqual(fast0, ref0);

    const extentsJ: IAutoMovieViewSectionField.IStationJet[] = [
      [12, 0.3, -0.1],
      [10, -0.2, 0.05],
      [11, 0.1, 0.02],
      [9, -0.15, -0.03],
    ];
    const shouldersJ: IAutoMovieViewSectionField.IStationJet[] = [
      [0.55, 0.01, 0],
      [0.52, -0.02, 0.01],
      [0.58, 0.015, -0.005],
      [0.54, 0, 0],
    ];
    const touchJ: IAutoMovieViewSectionField.IStationJet[] = [
      [0.2, 0.05, 0],
      [-0.1, -0.02, 0],
      [0.15, 0.01, 0],
      [-0.05, 0.03, 0],
    ];
    const quartersJ: IAutoMovieViewSectionField.IStationJet[][][] = [
      [
        [
          [6, 0.2, 0.01],
          [7, -0.1, 0.02],
          [2.2, 0.04, -0.01],
          [0.55, 0.005, 0],
        ],
      ],
      [],
      [],
      [],
    ];
    const fast1: IChainFieldInput1 = requireGeometryValue(
      controls1(extentsJ, shouldersJ, touchJ, quartersJ),
    );
    const ref1: IAutoMovieViewChain.IFieldInput = requireGeometryValue(
      controls(extentsJ, shouldersJ, touchJ, quartersJ),
    );
    assert.equal(fast1.points.length, ref1.points.length);
    for (let i: number = 0; i < fast1.points.length; ++i) {
      for (let axis: number = 0; axis < 2; ++axis) {
        assert.ok(Object.is(fast1.points[i]![axis]![0], ref1.points[i]![axis]![0]));
        assert.ok(Object.is(fast1.points[i]![axis]![1], ref1.points[i]![axis]![1]));
        assert.ok(Object.is(fast1.tangents[i]![axis]![0], ref1.tangents[i]![axis]![0]));
        assert.ok(Object.is(fast1.tangents[i]![axis]![1], ref1.tangents[i]![axis]![1]));
      }
      assert.ok(Object.is(fast1.shoulders[i]![0], ref1.shoulders[i]![0]));
      assert.ok(Object.is(fast1.shoulders[i]![1], ref1.shoulders[i]![1]));
    }

    const hostSurface: IAutoMovieSolidSurface = cylinderSurface(
      "host",
      [0, 0, 0],
      [1, 0, 0],
      [0, 1, 0],
      10,
    );
    const partSurface: IAutoMovieSolidSurface = cylinderSurface(
      "part",
      [0, 0, 0],
      [0, 0, 1],
      [0, 1, 0],
      5,
    );
    const arcTrace: IAutoMovieSolidIntersection.IResult =
      solidIntersectionTraceCreate(
        {
          part: partSurface,
          host: { type: "surface", surface: hostSurface },
          seed: { s: 10, phi: 0, y: 0, theta: 0 },
          count: 16,
          tolerance: 1e-6,
          grazing: 0.05,
          parameter: { kind: "arc" },
        },
        12,
        4,
        8,
      );
    assert.ok(arcTrace.curve !== null);
    assert.equal(arcTrace.curve.points.length, 16);
  });

  test("enforces deterministic D0/D1/D2 call budgets and station LRU bounds on consumer paths", (): void => {
    interface ICountedSurface {
      readonly surface: IAutoMovieSolidSurface;
      d0: number;
      d1: number;
      d2: number;
      reset(): void;
    }

    function wrapSurface(base: IAutoMovieSolidSurface): ICountedSurface {
      const baseJet1:
        | ((
            u: number,
            v: number,
          ) => IAutoMovieResult<ISolidSurfaceJet1, IAutoMovieGeometryError, null>)
        | undefined = base.jet1;
      const state: ICountedSurface = {
        surface: undefined as unknown as IAutoMovieSolidSurface,
        d0: 0,
        d1: 0,
        d2: 0,
        reset(): void {
          state.d0 = 0;
          state.d1 = 0;
          state.d2 = 0;
        },
      };
      const wrapped: IAutoMovieSolidSurface = {
        name: base.name,
        orientation: base.orientation,
        period: base.period,
        domain: base.domain,
        jet(u: number, v: number): ReturnType<IAutoMovieSolidSurface["jet"]> {
          state.d2 += 1;
          return base.jet(u, v);
        },
        ...(base.point === undefined
          ? {}
          : {
              point(
                u: number,
                v: number,
              ): ReturnType<NonNullable<IAutoMovieSolidSurface["point"]>> {
                state.d0 += 1;
                return base.point!(u, v);
              },
            }),
      };
      if (baseJet1 !== undefined) {
        wrapped.jet1 = (
          u: number,
          v: number,
        ): IAutoMovieResult<ISolidSurfaceJet1, IAutoMovieGeometryError, null> => {
          state.d1 += 1;
          return baseJet1(u, v);
        };
      }
      return {
        get surface(): IAutoMovieSolidSurface {
          return wrapped;
        },
        get d0(): number {
          return state.d0;
        },
        set d0(v: number) {
          state.d0 = v;
        },
        get d1(): number {
          return state.d1;
        },
        set d1(v: number) {
          state.d1 = v;
        },
        get d2(): number {
          return state.d2;
        },
        set d2(v: number) {
          state.d2 = v;
        },
        reset: state.reset,
      };
    }

    const host: ICountedSurface = wrapSurface(
      cylinderSurface("host", [0, 0, 0], [1, 0, 0], [0, 1, 0], 10),
    );
    const part: ICountedSurface = wrapSurface(
      cylinderSurface("part", [0, 0, 0], [0, 0, 1], [0, 1, 0], 5),
    );
    const atlas: IAutoMovieSolidAtlas = {
      name: "host-atlas",
      faces: [host.surface],
      kept: (): { success: true; value: boolean } => ({
        success: true,
        value: true,
      }),
      across: (): { success: true; value: null } => ({
        success: true,
        value: null,
      }),
    };
    const law: IAutoMovieSolidTraceLaw.ILaw = {
      g: (
        _p: readonly [number, number, number],
        phi: number,
        t: number,
      ): number => phi - t,
      grad: (): [[number, number, number], number] => [[0, 0, 0], 1],
      gt: (): number => -1,
      extra: (): number => 0,
      angle: (p: readonly [number, number, number]): number =>
        Math.atan2(p[2], p[0]),
    };

    // 1. solidTraceSolveSolveOn: exact 1 D2 call per surface at convergence.
    const solved: IAutoMovieSolidIntersection.IPoint | null =
      solidTraceSolveSolveOn(
        part.surface,
        atlas,
        law,
        0.6,
        [9.0, 0.55, 4.0, 0.3],
        1e-8,
        0,
        { left: 2 },
      );
    assert.ok(solved !== null);
    assert.equal(part.d2, 1);
    assert.equal(host.d2, 1);
    assert.ok(part.d1 >= 2 && host.d1 >= 2);

    // 2. solidIntersectionTraceCreate (phase & arc): Newton stays on D1.
    for (const kind of ["phase", "arc"] as const) {
      part.reset();
      host.reset();
      const traced: IAutoMovieSolidIntersection.IResult =
        solidIntersectionTraceCreate(
          {
            part: part.surface,
            host: { type: "surface", surface: host.surface },
            seed: { s: 10, phi: 0, y: 0, theta: 0 },
            count: 16,
            tolerance: 1e-6,
            grazing: 0.05,
            parameter: { kind },
          },
          12,
          4,
          8,
        );
      assert.ok(traced.curve !== null, `trace kind=${kind}`);
      assert.ok(
        part.d1 > part.d2 && host.d1 > host.d2,
        `expected D1 > D2 on ${kind} trace: part=(${part.d1},${part.d2}) host=(${host.d1},${host.d2})`,
      );
      assert.ok(
        part.d2 <= 64 && host.d2 <= 64,
        `bounded D2 on ${kind} trace: part=${part.d2} host=${host.d2}`,
      );
    }

    // 3. solidRailExplain: exact 1 D2 call per surface at rail endpoints.
    part.reset();
    host.reset();
    const explained: IAutoMovieSolidRail.IExplanation = solidRailExplain(
      part.surface,
      atlas,
      solved,
      "outside",
      { type: "chord", chord: 1.5 },
      1.5,
      "station",
    );
    assert.ok(explained.rail !== null);
    assert.equal(part.d2, 1);
    assert.equal(host.d2, 1);
    assert.ok(part.d1 >= 2 && host.d1 >= 2);

    // 4. solidJoinCompose: dedupes curve.at(t) and reuses outJets in ribbons.
    part.reset();
    host.reset();
    const traceForJoin: IAutoMovieSolidIntersection.IResult =
      solidIntersectionTraceCreate(
        {
          part: part.surface,
          host: { type: "surface", surface: host.surface },
          seed: { s: 10, phi: 0, y: 0, theta: 0 },
          count: 16,
          tolerance: 1e-6,
          grazing: 0.05,
          parameter: { kind: "phase" },
        },
        12,
        4,
        8,
      );
    assert.ok(traceForJoin.curve !== null);
    const curveAtCounts: Map<number, number> = new Map();
    const baseCurve: IAutoMovieSolidIntersection.ICurve = traceForJoin.curve;
    const countedCurve: IAutoMovieSolidIntersection.ICurve = {
      ...baseCurve,
      at(t: number): IAutoMovieSolidIntersection.IPoint | null {
        curveAtCounts.set(t, (curveAtCounts.get(t) ?? 0) + 1);
        return baseCurve.at(t);
      },
    };
    part.reset();
    host.reset();
    const composed: IAutoMovieSolidJoin.IResult = solidJoinCompose(
      {
        part: part.surface,
        host: { type: "surface", surface: host.surface },
        seed: { s: 10, phi: 0, y: 0, theta: 0 },
        count: 16,
        tolerance: 1e-6,
        grazing: 0.05,
        curve: countedCurve,
        width: {
          part: { type: "sampled", width: (): number => 1.5 },
          host: (): number => 1.5,
        },
      },
      "outside",
      false,
    );
    assert.ok(composed.join !== null);
    for (const [t, hits] of curveAtCounts)
      assert.equal(hits, 1, `expected curve.at(${t}) called once, got ${hits}`);
    // Each unique t evaluated during compose (16 columns + 32 normalCheck neighbors)
    // does 1 rail D2 per surface + 1 curve.at D2 per surface for non-grid t.
    assert.ok(
      part.d2 <= 16 + 32 * 2 && host.d2 <= 16 + 32 * 2,
      `expected outJets reuse without duplicate ribbon D2 reads: part=${part.d2} host=${host.d2}`,
    );

    // 5. D0/D1-only consumers invoke zero D2 calls.
    part.reset();
    host.reset();
    requireGeometryValue(solidMeshTessellatePoint(host.surface, 0, 0.5));
    assert.equal(host.d0, 1);
    assert.equal(host.d2, 0);
    requireGeometryValue(solidMeshWriteOutward(host.surface, 0, 0.5));
    assert.equal(host.d1, 1);
    assert.equal(host.d2, 0);
    requireGeometryValue(
      createConstructionSeedsNearest(host.surface, [0, 10, 0]),
    );
    assert.ok(host.d0 > 0);
    assert.equal(host.d2, 0);

    // 6. gridSolidMesh (untrimmed and trimmed): exact stations * phases D1, 0 D2.
    host.reset();
    const stations: number[] = [-15, -9, -3, 3, 9, 15];
    const phases: number[] = Array.from(
      { length: 8 },
      (_: unknown, k: number): number => (2 * Math.PI * k) / 8,
    );
    const untrimmedMesh: IAutoMovieSolidMesh.IMesh = solidMeshCreate();
    requireGeometryValue(
      gridSolidMesh(untrimmedMesh, {
        surface: host.surface,
        stations,
        phases,
        loops: [],
      }),
    );
    assert.equal(host.d1, stations.length * phases.length);
    assert.equal(host.d2, 0);

    host.reset();
    const trimmedMesh: IAutoMovieSolidMesh.IMesh = solidMeshCreate();
    const owner: number = AutoMovieGeometrySolidMeshWrite.owner(
      trimmedMesh,
      host.surface,
    );
    const holeChart: AutoMovieVector2Tuple[] = [
      [-6, 0.5],
      [6, 0.5],
      [6, 2.0],
      [-6, 2.0],
    ];
    const holeVerts: number[] = holeChart.map(
      ([u, v]: AutoMovieVector2Tuple): number => {
        const pt: AutoMovieVector3Tuple = requireGeometryValue(
          host.surface.point!(u, v),
        );
        return AutoMovieGeometrySolidMeshWrite.vertex(trimmedMesh, pt, owner, u, v);
      },
    );
    host.reset();
    requireGeometryValue(
      gridSolidMesh(trimmedMesh, {
        surface: host.surface,
        stations,
        phases,
        loops: [{ kind: "hole", vertices: holeVerts, chart: holeChart }],
      }),
    );
    assert.equal(host.d1, stations.length * phases.length);
    assert.equal(host.d2, 0);

    // 7. solidChainSurface 8-slot station LRU under interleaved & evicting queries.
    const rawAxis: IAutoMovieViewAxis.IAxis = AutoMovieGeometryViewAxis.straight(
      [0, 0, 0],
      [1, 0, 0],
      [0, 1, 0],
    );
    let axisAtCalls: number = 0;
    let axisJetCalls: number = 0;
    const countedAxis: IAutoMovieViewAxis.IAxis = {
      at(station: number): ReturnType<IAutoMovieViewAxis.IAxis["at"]> {
        axisAtCalls += 1;
        return rawAxis.at(station);
      },
      jet(
        station: number,
        parameter?: Parameters<NonNullable<IAutoMovieViewAxis.IAxis["jet"]>>[1],
      ): IAutoMovieViewAxisJet.IJet | null {
        axisJetCalls += 1;
        return rawAxis.jet!(station, parameter);
      },
    };
    const loftStations: number[] = [-20, 0, 20];
    const outlineOf = (tag: string, value: number): {
      knots: { site: string; station: number; value: number }[];
    } => ({
      knots: loftStations.map(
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
    const lruLoft: IAutoMovieViewLoft.IResult = AutoMovieGeometryViewLoft.create({
      name: "lru.cyl",
      axis: countedAxis,
      stations: loftStations,
      front: { positive: outlineOf("fp", 10), negative: outlineOf("fn", -10) },
      side: { positive: outlineOf("sp", 10), negative: outlineOf("sn", -10) },
      fullness: {
        kind: "shoulder",
        shoulder: outlineOf("s", AutoMovieGeometryViewSection.ELLIPSE),
      },
      order: 12,
      samples: 24,
    });
    assert.ok(lruLoft.surface !== null);
    const lruSurface: IAutoMovieSolidSurface = lruLoft.surface;
    const lruJet1:
      | ((
          u: number,
          v: number,
        ) => IAutoMovieResult<ISolidSurfaceJet1, IAutoMovieGeometryError, null>)
      | undefined = lruSurface.jet1;
    assert.ok(lruJet1 !== undefined && lruSurface.point !== undefined);

    axisAtCalls = 0;
    axisJetCalls = 0;
    const fourStations: readonly number[] = [-12, -4, 4, 12];
    for (let p: number = 0; p < 8; ++p) {
      const phi: number = (2 * Math.PI * p) / 8;
      for (const s of fourStations) requireGeometryValue(lruJet1(s, phi));
    }
    assert.equal(axisJetCalls, 4);
    assert.equal(axisAtCalls, 0);

    axisAtCalls = 0;
    axisJetCalls = 0;
    for (let p: number = 0; p < 8; ++p) {
      const phi: number = (2 * Math.PI * p) / 8;
      for (const s of fourStations)
        requireGeometryValue(lruSurface.point(s, phi));
    }
    assert.equal(axisAtCalls, 4);
    assert.equal(axisJetCalls, 0);

    // Querying 9 distinct stations exceeds the 8-slot cache cleanly and recomputes station 0.
    axisJetCalls = 0;
    for (let k: number = 0; k < 9; ++k)
      requireGeometryValue(lruJet1(-16 + k * 4, 0.25));
    const afterNine: number = axisJetCalls;
    requireGeometryValue(lruJet1(-16, 0.25));
    assert.equal(axisJetCalls, afterNine + 1);

    // 8. solidTrimCreate returned methods: ribbon reads surface.jet once (0 D1) and inside reads 0 jets.
    const trimLandmarks: AutoMovieVector3Tuple[] = [];
    const trimGuesses: { station: number; phase: number }[] = [];
    for (let k: number = 0; k < 8; ++k) {
      const angle: number = (2 * Math.PI * k) / 8;
      const s: number = 3 * Math.cos(angle);
      const phi: number = 0.25 * Math.sin(angle);
      const pt: AutoMovieVector3Tuple = requireGeometryValue(
        host.surface.point!(s, phi),
      );
      trimLandmarks.push(pt);
      trimGuesses.push({ station: s, phase: phi });
    }
    host.reset();
    const trimmed: IAutoMovieSolidTrim.IResult = solidTrimCreate(
      host.surface,
      trimLandmarks,
      trimGuesses,
      1e-6,
    );
    assert.ok(trimmed.trim !== null);
    host.reset();
    for (let k: number = 0; k < 10; ++k) {
      trimmed.trim.inside(-12 + k * 2.5, 0.1 * k);
    }
    assert.equal(host.d0, 0);
    assert.equal(host.d1, 0);
    assert.equal(host.d2, 0);
    for (let k: number = 0; k < 4; ++k) {
      requireGeometryValue(trimmed.trim.ribbon((Math.PI * k) / 2, 1.0));
    }
    assert.equal(host.d1, 0);
    assert.equal(host.d2, 4);
  });
});
