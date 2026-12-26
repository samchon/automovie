import type {
  IAutoMovieConstructionCurve,
  IAutoMovieConstructionWidth,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieGeometryConstruction } from "./AutoMovieGeometryConstruction";
import { AutoMovieGeometryConstructionPortField } from "./AutoMovieGeometryConstructionPortField";
import { AutoMovieGeometryConstructionSkin } from "./AutoMovieGeometryConstructionSkin";
import { AutoMovieGeometryConstructionSplitBand } from "./AutoMovieGeometryConstructionSplitBand";
import { AutoMovieGeometryConstructionState } from "./AutoMovieGeometryConstructionState";
import { AutoMovieGeometryConstructionViews } from "./AutoMovieGeometryConstructionViews";
import { AutoMovieGeometryConstructionWidths } from "./AutoMovieGeometryConstructionWidths";
import type { IAutoMovieConstructionState } from "./IAutoMovieConstructionState";
import type { IAutoMovieSolidBody } from "../solid/IAutoMovieSolidBody";
import type { IAutoMovieSolidSurface } from "../solid/IAutoMovieSolidSurface";

describe("AutoMovieGeometryConstruction public namespaces", (): void => {
  test("ConstructionViews point, vector, and parameter convert metres to millimetres and keep directions dimensionless", (): void => {
    assert.deepEqual(
      AutoMovieGeometryConstructionViews.point({ x: 0.25, y: -1.5, z: 3 }),
      [250, -1500, 3000],
    );
    assert.deepEqual(
      AutoMovieGeometryConstructionViews.vector({ x: 0, y: -2, z: 0.5 }),
      [0, -2, 0.5],
    );
    const param = AutoMovieGeometryConstructionViews.parameter({
      type: "angle",
      centre: { x: 0.1, y: -0.2, z: 0.3 },
      normal: { x: 0, y: 1, z: 0 },
      reference: { x: 1, y: 0, z: 0 },
    });
    assert.equal(param.kind, "angle");
    assert.deepEqual(param.centre, [100, -200, 300]);
    assert.deepEqual(param.normal, [0, 1, 0]);
  });

  test("ConstructionState snap and restore roll back unrelated body faces, cycles, and state lists", (): void => {
    const surface = (name: string): IAutoMovieSolidSurface => ({
      name,
      orientation: 1,
      jet: () => ({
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
    });
    const body: IAutoMovieSolidBody.IBody = {
      name: "box",
      faces: [
        {
          surface: surface("f0"),
          stations: [0, 1],
          phases: [0, 1],
          cycles: [{ kind: "end", vertices: [0], chart: [[0, 0]], neighbours: [] }],
        },
      ],
      mesh: { positions: [0, 0, 0], coordinates: [0, 0, 0], indices: [], owners: [] },
      blends: [],
    };
    const state: IAutoMovieConstructionState.IState = {
      faces: new Map([["f0", 0]]),
      chains: new Map(),
      chainList: [],
      chainSurfaces: [surface("f0")],
      blendSurfaces: [],
      joins: [],
      trims: [],
      diagnostics: [],
      overrides: new Map(),
    };
    const snap = AutoMovieGeometryConstructionState.snap(body, state);
    body.faces.push({ surface: surface("f1"), stations: [0], phases: [0], cycles: [] });
    body.mesh.positions.push(10, 20, 30);
    state.faces.set("f1", 1);
    AutoMovieGeometryConstructionState.restore(body, state, snap);
    assert.equal(body.faces.length, 1);
    assert.equal(body.mesh.positions.length, 3);
    assert.deepEqual([...state.faces.keys()], ["f0"]);
  });

  test("ConstructionWidths.traced classifies all width law variants", (): void => {
    const cases: readonly [IAutoMovieConstructionWidth, boolean][] = [
      [{ type: "chord", value: 0.02 }, false],
      [{ type: "station", value: 0.5 }, false],
      [{ type: "fold", radius: 0.01, cap: 0.05 }, true],
      [{ type: "curvature", share: 0.25, cap: 0.05, end: null }, true],
      [{ type: "chords", values: [0.01, 0.02, 0.01, 0.02], clock: "phase" }, true],
      [{ type: "chords", values: [0.01, 0.02, 0.01, 0.02], clock: "curve" }, false],
    ];
    for (const [width, expected] of cases)
      assert.equal(AutoMovieGeometryConstructionWidths.traced(width), expected);
  });

  test("ConstructionPortField constant and periodic evaluate values and derivatives across unrelated tables", (): void => {
    const c = AutoMovieGeometryConstructionPortField.constant(3.5);
    assert.deepEqual(c.at(0), [3.5, 0, 0]);
    assert.deepEqual(c.at(2.1), [3.5, 0, 0]);

    const p = AutoMovieGeometryConstructionPortField.periodic([1, 2, 1, 0]);
    const atZero = p.at(0);
    const atPeriod = p.at(2 * Math.PI);
    assert.ok(Math.abs(atZero[0] - 1) < 1e-12);
    assert.ok(Math.abs(atPeriod[0] - atZero[0]) < 1e-12);
    assert.ok(Math.abs(atPeriod[1] - atZero[1]) < 1e-12);
  });

  test("ConstructionSkin.mesh converts body positions from millimetres to metres and maps face owners", (): void => {
    const surf: IAutoMovieSolidSurface = {
      name: "panel",
      orientation: 1,
      jet: () => ({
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
      name: "prism",
      faces: [{ surface: surf, stations: [0], phases: [0], cycles: [] }],
      mesh: {
        positions: [1000, -500, 250, 0, 1000, 0, 0, 0, 1000],
        coordinates: [0, 0, 0, 0, 1, 0, 0, 0, 1],
        indices: [0, 1, 2],
        owners: [{ surface: surf, name: "panel", point: () => ({ success: true, value: [0, 0, 0] }) }],
      },
      blends: [],
    };
    const skin = AutoMovieGeometryConstructionSkin.mesh(body);
    assert.deepEqual(Array.from(skin.positions), [1, -0.5, 0.25, 0, 1, 0, 0, 0, 1]);
    assert.deepEqual(skin.owners, ["panel"]);
  });

  test("ConstructionSplitBand railAt and weight evaluate constant rails, curve rails, and smoothstep windows", (): void => {
    const surf: IAutoMovieSolidSurface = {
      name: "side",
      orientation: 1,
      jet: () => ({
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
    const constRail = AutoMovieGeometryConstructionSplitBand.railAt(
      { surface: surf, station: 42, into: 1 },
      1.2,
    );
    assert.ok(constRail.success && constRail.value === 42);
    const lawRail = AutoMovieGeometryConstructionSplitBand.railAt(
      { surface: surf, station: 0, into: 1, along: () => ({ success: true, value: 15 }) },
      0.5,
    );
    assert.ok(lawRail.success && lawRail.value === 15);

    assert.equal(AutoMovieGeometryConstructionSplitBand.weight(0.5, undefined), 0);
    const crease = { start: 1, end: 2, transition: 0.5 };
    assert.equal(AutoMovieGeometryConstructionSplitBand.weight(1.5, crease), 1);
    assert.equal(AutoMovieGeometryConstructionSplitBand.weight(0, crease), 0);
    const mid: number = AutoMovieGeometryConstructionSplitBand.weight(0.75, crease);
    assert.ok(Math.abs(mid - 0.5) < 1e-12);
  });

  test("Construction createRealizationProfile and markConstructionCurves handle zeroed profiles and all curve kinds", (): void => {
    const profile = AutoMovieGeometryConstruction.createRealizationProfile();
    assert.equal(profile.totalMs, 0);
    assert.equal(profile.counters.faces, 0);

    const curves: readonly IAutoMovieConstructionCurve[] = [
      { id: "c0", part: "p", kind: "section", points: [0, 0, 0, 1, 0, 0], closed: false, flagged: false },
      { id: "c1", part: "p", kind: "guide", points: [0, 0, 0, 0, 1, 0], closed: false, flagged: true },
      { id: "c2", part: "p", kind: "axis", points: [0, 0, 0, 0, 0, 1], closed: false, flagged: false },
    ];
    const marks = AutoMovieGeometryConstruction.markConstructionCurves(curves, "partA");
    assert.deepEqual(
      marks.map((m) => [m.path, m.kind, m.color]),
      [
        ["partA/c0", "curve/section", 0x59a0f4],
        ["partA/c1", "curve/guide", 0x59cb89],
        ["partA/c2", "curve/axis", 0x00e5ff],
      ],
    );
    const unanchored = AutoMovieGeometryConstruction.markConstructionCurves(curves.slice(0, 1), "");
    assert.equal(unanchored[0]!.path, "c0");
  });
});
