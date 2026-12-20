import assert from "node:assert/strict";

import { nclose } from "@automovie/config";
import { AutoMovieGeometryViewLoft } from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieConstructionSource,
  IAutoMovieHumanConicLoft,
  IAutoMovieSolidSurface,
  IAutoMovieViewLoft,
  IAutoMovieViewPart,
} from "@automovie/interface";
import { test } from "vitest";

import { AutoMovieHumanConicSection } from "../../generation/body/surface/AutoMovieHumanConicSection";
import { humanConicLoftMirror } from "../conic/conic-loft/humanConicLoftMirror";
import { humanConicLoftSource } from "../conic/conic-loft/humanConicLoftSource";
import { humanNativeSourceLawCreate } from "../conic/native-source-law/humanNativeSourceLawCreate";
import { createHumanSkinTubeFrames } from "../test/skin-rig/createHumanSkinTubeFrames";
import type { IHumanAnatomicalChart } from "./IHumanAnatomicalChart";
import type { IHumanAnatomicalCharts } from "./IHumanAnatomicalCharts";
import type { IHumanAnatomicalSource } from "./IHumanAnatomicalSource";
import { prepareHumanAnatomicalChart } from "./prepareHumanAnatomicalChart";
import { prepareHumanAnatomicalSources } from "./prepareHumanAnatomicalSources";

/** Straight off-centre ellipse with radius controlled independently in u. */
function publication(mirror: boolean, scale: number): {
  source: IHumanAnatomicalSource;
  declaration: IAutoMovieConstructionSource;
  part: IAutoMovieViewPart;
  loft: IAutoMovieViewLoft.IResult;
  build: IHumanAnatomicalCharts;
} {
  const knots: number[] = [0, 40, 90];
  const w: number = Math.SQRT2 - 1;
  const family: IAutoMovieHumanConicLoft.IFamily = {
    name: "wall",
    centres: [[0, 200, 100], [0, 290, 100]],
    halves: [],
    up: [1, 0, 0],
    knots,
    layout: AutoMovieHumanConicSection.limb(0),
    values: [40, 0, 0, 25, -40, 0, 0, -25, w, w, w, w].map(
      (x: number): number[] => knots.map((): number => x),
    ),
  };
  const original: IAutoMovieViewPart = humanConicLoftSource(
    mirror ? humanConicLoftMirror(family, "wall") : family,
  );
  const part: IAutoMovieViewPart = humanNativeSourceLawCreate(
    original, original.axis, [scale, 1], [],
  );
  const loft: IAutoMovieViewLoft.IResult = AutoMovieGeometryViewLoft.create(part);
  assert.ok(loft.surface && loft.chain);
  const result: ReturnType<typeof prepareHumanAnatomicalSources> =
    prepareHumanAnatomicalSources([{
      label: "wall", segment: "humerus", parent: null, slot: 0,
      side: mirror ? "left" : "right", mirror,
      joint: mirror ? "leftUpperArm" : "rightUpperArm",
      domain: mirror
        ? { type: "loft", station: [5, 80], phase: [0.25, -0.5], orientation: -1 }
        : { type: "loft", station: [-1, 91], phase: [0, 2 * Math.PI], orientation: 1 },
    }], createHumanSkinTubeFrames(), new Map([["humerus", "right"]]));
  assert.ok(result.success);
  const source: IHumanAnatomicalSource = result.value[0]!;
  const declaration: IAutoMovieConstructionSource = {
    type: "source", name: part.name, source: "arm",
  };
  return {
    source, declaration, part, loft,
    build: {
      occurrences: new Map([[source, { declaration, part, loft }]]),
      sources: new Map([[declaration.source, part]]),
      lofts: new Map([[part, loft]]),
    },
  };
}

/** A few dozen floating-point operations below 300 mm permit 1e-12 mm. */
function check(actual: AutoMovieVector3Tuple, expected: AutoMovieVector3Tuple): void {
  for (let i: number = 0; i < 3; ++i)
    assert.ok(nclose(actual[i]!, expected[i]!, 1e-12));
}

test("binds an exact occurrence and retains its original scale across edits", (): void => {
  const a: ReturnType<typeof publication> = publication(false, 1);
  const b: ReturnType<typeof publication> = publication(false, 1.25);
  const captured: ReturnType<typeof prepareHumanAnatomicalChart> =
    prepareHumanAnatomicalChart(a.build, a.source);
  assert.ok(captured.success);
  assert.equal(captured.value.declaration, a.declaration);
  assert.equal(captured.value.diagnostics, a.loft.diagnostics);
  const edited: ReturnType<typeof prepareHumanAnatomicalChart> =
    prepareHumanAnatomicalChart(b.build, b.source);
  assert.ok(edited.success);
  const invalid: IHumanAnatomicalCharts = {
    occurrences: b.build.occurrences,
    get sources(): IHumanAnatomicalCharts["sources"] { throw new Error("foreign source"); },
    get lofts(): IHumanAnatomicalCharts["lofts"] { throw new Error("foreign loft"); },
  };
  assert.equal(prepareHumanAnatomicalChart(invalid, a.source).success, false);
  for (const build of [
    { ...b.build, occurrences: a.build.occurrences },
    { ...a.build, sources: b.build.sources },
    { ...a.build, lofts: b.build.lofts },
    { ...a.build, lofts: new Map([[a.part, b.loft]]) },
    { ...a.build, sources: new Map([[a.declaration.source, { ...a.part, name: "other" }]]) },
  ]) assert.equal(prepareHumanAnatomicalChart(build, a.source).success, false);
  for (const [reader, radius] of [[edited.value, 50], [captured.value, 40]] as const) {
    const phases: number[] = [Math.PI / 2, 0, Math.PI, 0];
    const ring: ReturnType<IHumanAnatomicalChart["section"]> = reader.section(15, phases);
    assert.ok(ring.success);
    check(ring.value[0]!, [0, 215, 125]);
    check(ring.value[1]!, [radius, 215, 100]);
    check(ring.value[2]!, [-radius, 215, 100]);
    ring.value[1]![0] = 0;
    check(ring.value[3]!, [radius, 215, 100]);
    for (const station of [0, 15, 90]) {
      const p: ReturnType<IHumanAnatomicalChart["point"]> = reader.point(station, 0);
      assert.ok(p.success);
      check(p.value, [radius, 200 + station, 100]);
      p.value[0] = 0;
    }
    for (const station of [-1e-10, 90 + 1e-10, NaN, Infinity]) {
      assert.equal(reader.point(station, 0).success, false);
      assert.equal(reader.section(station, phases).success, false);
    }
  }
});

test("mirrored directed sector rejects invalid requests before evaluating the chart", (): void => {
  const a: ReturnType<typeof publication> = publication(true, 1);
  const surface: IAutoMovieSolidSurface = a.loft.surface!;
  let jets: number = 0;
  const fallback: IAutoMovieViewLoft.IResult = {
    ...a.loft,
    surface: {
      ...surface, point: undefined,
      jet(station: number, phase: number): ReturnType<IAutoMovieSolidSurface["jet"]> {
        ++jets;
        return surface.jet(station, phase);
      },
    },
  };
  const bound: ReturnType<typeof prepareHumanAnatomicalChart> =
    prepareHumanAnatomicalChart({
      ...a.build,
      occurrences: new Map([[a.source, {
        declaration: a.declaration, part: a.part, loft: fallback,
      }]]),
      lofts: new Map([[a.part, fallback]]),
    }, a.source);
  assert.ok(bound.success);
  const chart: IHumanAnatomicalChart = bound.value;
  for (const phase of [0.26, -0.51, Math.PI, NaN, Infinity]) {
    assert.equal(chart.point(15, phase).success, false);
    assert.equal(chart.section(15, [0, phase]).success, false);
  }
  for (const station of [4.99, 80.01])
    assert.equal(chart.point(station, 0).success, false);
  assert.equal(jets, 0);
  let reads: number = 0;
  const phases: number[] = [0.25, 0, 2 * Math.PI, -0.5];
  Object.defineProperty(phases, 1, { get(): number { ++reads; return 0; } });
  for (const station of [5, 80]) {
    const ring: ReturnType<IHumanAnatomicalChart["section"]> = chart.section(station, phases);
    assert.ok(ring.success);
    check(ring.value[1]!, [40, 200 + station, -100]);
    check(ring.value[2]!, [40, 200 + station, -100]);
    for (const [i, phase] of [0.25, 0, 2 * Math.PI, -0.5].entries()) {
      const p: ReturnType<IHumanAnatomicalChart["point"]> = chart.point(station, phase);
      assert.ok(p.success);
      check(p.value, ring.value[i]!);
    }
  }
  assert.equal(reads, 2);
  assert.equal(jets, 8);
});
