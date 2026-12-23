import type { IAutoMovieConstructionNode } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { admitConstructionGrid } from "./admitConstructionGrid";
import { realizeConstruction } from "./realizeConstruction";
import type {
  IAutoMovieGeometryRealization,
} from "../../geometry/construction/IAutoMovieGeometryRealization";

test("reports an invalid circumferential chord", () => {
  const result = admitConstructionGrid({
    chord: 0.001,
    grid: new Map([["rib", { phaseChord: 0, requiredPhases: [0] }]]),
  });
  assert.ok(!result.success);
  assert.deepEqual(result.errors.map(({ path }) => path), [
    "$input.grid.rib.phaseChord",
  ]);
});

test("only global and window chord requests need retained station rings", (): void => {
  const result: ReturnType<typeof admitConstructionGrid> = admitConstructionGrid({
    chord: 0.001,
    grid: new Map<string, IAutoMovieGeometryRealization.IFaceGrid>([
      ["phase", { phases: 48 }],
      ["step", { maxStationStep: 0.01 }],
      ["global", { stationChord: 0.002 }],
      ["local", { windows: [{ start: 0, end: 1, stationChord: 0.001 }] }],
    ]),
  });
  assert.ok(result.success && result.value);
  assert.deepEqual([...result.value], ["global", "local"]);
});

test("non-positive chord controls reject before any construction node is read", (): void => {
  for (const chord of [0, -1])
    assert.throws(() => realizeConstruction({
      name: "unread",
      get root(): IAutoMovieConstructionNode {
        throw new Error("unexpected tree read");
      },
    }, { chord, skin: false }), /chord .* is not positive/);
});

test("construction grid reports every invalid scalar in encounter order", (): void => {
  const spec: IAutoMovieGeometryRealization.IFaceGrid = {
    stationChord: 0,
    minStationStep: 0,
    maxStationStep: -1,
    phases: 13,
    windows: [{
      start: 1,
      end: 0,
      stationChord: 0,
      minStationStep: 0,
      maxStationStep: -1,
    }],
    phaseWindows: [{ start: 1, end: 0, weight: 0 }],
  };
  const result: ReturnType<typeof admitConstructionGrid> = admitConstructionGrid({
    chord: 0.001,
    chords: new Map([["one", 0], ["two", -1]]),
    grid: new Map([["three", spec]]),
  });
  assert.equal(result.success, false);
  assert.deepEqual(result.errors.map(({ path }) => path), [
    "$input.chords.one", "$input.chords.two",
    "$input.grid.three.stationChord", "$input.grid.three.minStationStep",
    "$input.grid.three.maxStationStep", "$input.grid.three.phases",
    "$input.grid.three.windows[0]",
    "$input.grid.three.windows[0].stationChord", "$input.grid.three.windows[0].minStationStep",
    "$input.grid.three.windows[0].maxStationStep",
    "$input.grid.three.phaseWindows[0]", "$input.grid.three.phaseWindows[0].weight",
  ]);
});

test("zero weights and inverted intervals remain separate from valid equal station steps", (): void => {
  const valid: IAutoMovieGeometryRealization.IFaceGridWindow = { start: -1, end: 1, stationChord: 0.001, minStationStep: 0.01, maxStationStep: 0.01 };
  assert.ok(admitConstructionGrid({ chord: 0.001, grid: new Map([["a", {
    phases: 12, windows: [valid], phaseWindows: [{ start: -1, end: 1, weight: 1 }],
  }]]) }).success);
  const result: ReturnType<typeof admitConstructionGrid> = admitConstructionGrid({ chord: 0.001, grid: new Map([["a", {
    minStationStep: 1, maxStationStep: 0.25,
    windows: [{ ...valid, start: 1, maxStationStep: 0.005 }],
    phaseWindows: [{ start: 1, end: 1, weight: 0 }],
  }]]) });
  assert.equal(result.success, false);
  assert.deepEqual(result.errors.map(({ path }) => path), [
    "$input.grid.a", "$input.grid.a.windows[0]", "$input.grid.a.windows[0]",
    "$input.grid.a.phaseWindows[0]", "$input.grid.a.phaseWindows[0].weight",
  ]);
});
