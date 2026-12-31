import type { IAutoMovieModelShapeTube } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieGeometryModel } from "../../model/AutoMovieGeometryModel";
import { roundWall } from "../drawing-finish/roundWall";
import { ModelIssues } from "../model-runtime/ModelIssues";
import { matchFormingShape } from "../model-runtime/matchFormingShape";
import { compilePartCover } from "../part-model/compilePartCover";
import { resolvePartLayers } from "../part-model/resolvePartLayers";
import { identity } from "../rigid-transforms/transform/identity";
import { expandTubeIntervals } from "./expandTubeIntervals";
import { roundTube } from "./roundTube";

type Station = IAutoMovieModelShapeTube.IStation;
type Span = IAutoMovieModelShapeTube.IEllipse;
const lower = { y: 0, outer: 0.03, inner: 0.025 };
const middle = { y: 0.08, outer: 0.05, inner: 0.045 };
const upper = { y: 0.14, outer: 0.04, inner: 0.035 };
const opening: Span = { degrees: 0, widest: "finish", intervals: 4 };
const closing: Span = { degrees: 90, widest: "start", intervals: 3 };
const wall: IAutoMovieModelShapeTube = {
  type: "tube", segments: 8,
  stations: [{ ...lower, ellipse: opening }, { ...middle, ellipse: closing }, upper],
};

test("both directions preserve their endpoints and the ellipse through a full quadrant", () => {
  for (const widest of ["start", "finish"] as const)
    for (const degrees of [0, Number.MIN_VALUE, 1e-290, 12, 60, 90])
      for (const intervals of [1, 4, 8]) {
        const [a, b] = widest === "start" ? [middle, upper] : [lower, middle];
        const rows = expandTubeIntervals([{ ...a, ellipse: { widest, degrees, intervals } }, b]);
        assert.equal(rows.length, intervals + 1);
        assert.deepEqual(rows[0], a);
        assert.deepEqual(rows.at(-1), b);
        const edge = widest === "start" ? b : a;
        const angle = degrees * Math.PI / 180;
        for (let i = 1; i < intervals; ++i) {
          const t = (widest === "start" ? i : intervals - i) / intervals;
          // Independent cosine law away from zero. At the tiny test angles
          // the first correction to either limiting fraction is below one ulp.
          const height = degrees < 1e-200 ? t : Math.sin(t * angle) / Math.sin(angle);
          const inset = degrees < 1e-200 ? t * t : (1 - Math.cos(t * angle)) / (1 - Math.cos(angle));
          const row = rows[i]!;
          assert.ok(row.y > rows[i - 1]!.y && row.y < b.y);
          for (const k of ["y", "outer", "inner"] as const) {
            const fraction = k === "y" ? height : inset;
            const expected = middle[k] + (edge[k] - middle[k]) * fraction;
            assert.ok(Math.abs(row[k]! - expected) < 1e-14);
          }
        }
      }
});

test("a bore can close onto the axis without changing the next solid interval", () => {
  const end = { y: 0.18, outer: 0.02 };
  const neck = { y: 0.12, outer: 0.04 };
  const rows = expandTubeIntervals([
    { ...middle, ellipse: { degrees: 0, widest: "start", intervals: 2 } },
    { ...neck, ellipse: closing },
    end,
  ]);
  assert.equal(rows.length, 6);
  assert.ok(Math.abs(rows[1]!.inner! - middle.inner * 0.75) < 1e-16);
  assert.deepEqual(rows[2], neck);
  assert.ok(rows.slice(2).every((row) => !("inner" in row)));
  assert.deepEqual(rows.at(-1), end);
});

test("the wall, its drawing and the solid inside it share every station and account for the full volume", () => {
  const contents: IAutoMovieModelShapeTube = {
    ...wall,
    stations: wall.stations.map(({ y, inner, ellipse }) =>
      ({ y, outer: inner!, ...(ellipse && { ellipse }) })),
  };
  const solid: IAutoMovieModelShapeTube = {
    ...wall, stations: wall.stations.map(({ inner: _, ...rest }) => rest),
  };
  const rows = expandTubeIntervals(wall.stations);
  assert.equal(rows.length, 8);
  assert.deepEqual(rows[4], middle);
  assert.deepEqual(expandTubeIntervals(contents.stations),
    rows.map(({ y, inner }) => ({ y, outer: inner })));
  const drawing = roundWall(wall);
  assert.ok(drawing);
  assert.deepEqual(drawing.outer, rows.map(({ y, outer }) => ({ x: outer, y, z: outer })));
  assert.deepEqual(drawing.inner, rows.map(({ y, inner }) => ({ x: inner, y, z: inner })));

  const forms = (shape: IAutoMovieModelShapeTube) => {
    const built = AutoMovieGeometryModel.buildForms({ shape, physical: true });
    assert.ok(built.success, JSON.stringify(built.success || built.errors));
    return built.value;
  };
  const sectors = forms(wall);
  const fill = forms(contents);
  const full = forms(solid);
  assert.equal(sectors.length, 7 * 8);
  assert.equal(fill.length, 7);
  assert.equal(full.length, 7);
  for (let i = 0; i < 7; ++i) {
    const a = rows[i]!;
    const b = rows[i + 1]!;
    // Explicit octagons of circumradius r have area 2 sqrt(2) r².
    const frustum = (r: number, s: number) =>
      2 * Math.SQRT2 * (b.y - a.y) * (r * r + r * s + s * s) / 3;
    const shell = sectors.slice(8 * i, 8 * (i + 1)).reduce((sum, form) => sum + form.volume, 0);
    const inside = fill[i]!;
    assert.ok(Math.abs(inside.volume - frustum(a.inner!, b.inner!)) < 1e-15);
    assert.ok(Math.abs(full[i]!.volume - frustum(a.outer, b.outer)) < 1e-15);
    assert.ok(Math.abs(shell + inside.volume - full[i]!.volume) < 1e-15);
    assert.deepEqual(inside.sections!.map(({ centre }) => centre.y), [a.y, b.y]);
    assert.deepEqual(sectors[i * 8]!.sections![0].points.map(({ x, y }) => [x, y]), [
      [a.inner, a.y], [a.outer, a.y], [b.outer, b.y], [b.inner, b.y],
    ]);
  }
});

test("an ellipse gives the same rows before and after rounding, shaping and covering", () => {
  const old = [lower, middle, upper];
  assert.equal(expandTubeIntervals(old), old);
  assert.equal(roundTube(old), old);
  const stations = wall.stations.map((row, i) =>
    i === 2 ? { ...row, round: { radius: 0.001 } } : row);
  const drawn = { ...wall, stations };
  const explicit = { ...drawn, stations: expandTubeIntervals(stations) };
  assert.equal(expandTubeIntervals(explicit.stations), explicit.stations);
  assert.deepEqual(roundTube(stations), roundTube(explicit.stations));
  const matched = matchFormingShape(drawn, drawn);
  assert.ok(matched.type === "tube");
  assert.equal(roundTube(matched.stations).length, roundTube(stations).length);
  assert.ok(matched.stations.at(-1)!.round!.segments! > 0);
  const cover = (shape: IAutoMovieModelShapeTube) => {
    const issues = new ModelIssues();
    const result = resolvePartLayers({
      shape, baseSubstance: "steel", layers: [{ type: "cover", order: 1, thickness: 0.001, substance: "rubber" }],
      choices: {}, values: {}, units: {}, knownFaces: null, issues, layersPath: ["layers"], drawnOnly: false,
    });
    assert.deepEqual(issues.errors, []);
    assert.equal(result.coverMasses.length, 1);
    const { inside, outside } = result.coverMasses[0]!;
    assert.equal(inside, shape);
    assert.equal(outside, result.shape);
    return outside.stations;
  };
  const covered = cover(drawn);
  assert.equal(covered.length, stations.length);
  const sampled = cover(explicit);
  const rows = expandTubeIntervals(covered);
  assert.equal(rows.length, sampled.length);
  // One thickness on both ends of an interval moves every row between them by as much.
  for (const [i, { outer, ...row }] of rows.entries()) {
    const { outer: expected, ...rest } = sampled[i]!;
    assert.deepEqual(row, rest);
    assert.ok(Math.abs(outer - expected) < 1e-16);
  }
});

test("a moving tube cover follows all expanded rows of the outer meridian", () => {
  const issues = new ModelIssues();
  const cover = compilePartCover(
    "sleeve", "fabric", { parts: ["body"], meridians: 6, color: "#446688", roughness: 0.4 },
    [{ label: "body", shape: wall, link: "shaft", frameInLink: identity() }],
    new Map([["shaft", identity()]]), ["covers", "sleeve"], issues,
  );
  assert.deepEqual(issues.errors, []);
  assert.ok(cover);
  const rows = expandTubeIntervals(wall.stations);
  assert.equal(cover.spec.cols, rows.length);
  assert.equal(cover.spec.anchors.length, 6 * rows.length);
  for (const [i, { link, localPoint }] of cover.spec.anchors.entries()) {
    assert.equal(link, "shaft");
    const row = rows[i % rows.length]!;
    assert.equal(localPoint.y, row.y);
    assert.ok(Math.abs(Math.hypot(localPoint.x, localPoint.z) - row.outer) < 1e-14);
  }
});

test("invalid intervals fail before publishing any cells and a subsequent valid draw stays unchanged", () => {
  const build = (stations: readonly Station[]) =>
    AutoMovieGeometryModel.buildForms({ shape: { ...wall, stations }, physical: true });
  const valid = build(wall.stations);
  assert.ok(valid.success);
  const invalid = [
    [lower, { ...middle, ellipse: opening }],
    [{ ...lower, ellipse: opening }, { ...middle, y: lower.y }],
    [{ ...lower, y: 2 ** 53, ellipse: opening }, { ...middle, y: 2 ** 53 + 2 }],
    ...[{ degrees: -1 }, { degrees: 90.01 }, { intervals: 0 }, { intervals: 1.5 },
      { intervals: 65536 }].map((change) => [{ ...lower, ellipse: { ...opening, ...change } }, middle]),
  ];
  for (const rows of invalid) {
    const rejected = build(rows);
    assert.ok(!rejected.success);
    assert.equal(rejected.value, null);
    assert.ok(rejected.errors.some(({ kind }) => kind === "range"));
  }
  assert.deepEqual(build(wall.stations), valid);
});
