import { nclose, ulps } from "@automovie/config";
import type { IAutoMovieGeometryError } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieGeometrySolidBody } from "./AutoMovieGeometrySolidBody";
import type { IAutoMovieSolidCycle } from "./IAutoMovieSolidCycle";
import type { IAutoMovieSolidSurface } from "./IAutoMovieSolidSurface";

describe("AutoMovieGeometrySolidBody", (): void => {
  test("verifies create, atlas, draw, publish and ended across scales and orientations", (): void => {
    for (const scale of [0.1, 1, 10]) {
      const planeSurface = (name: string, zOff: number): IAutoMovieSolidSurface => ({
        name,
        orientation: 1,
        domain: [0, 10 * scale],
        jet: (u: number, v: number) => ({
          success: true,
          value: {
            p: [u, v, zOff],
            u: [1, 0, 0],
            v: [0, 1, 0],
            uu: [0, 0, 0],
            uv: [0, 0, 0],
            vv: [0, 0, 0],
          },
        }),
      });

      const body = AutoMovieGeometrySolidBody.create("box", [
        {
          surface: planeSurface("faceA", 0),
          stations: [0, 5 * scale, 10 * scale],
          phases: [0, 5 * scale, 10 * scale],
        },
        {
          surface: planeSurface("faceB", scale),
          stations: [0, 5 * scale, 10 * scale],
          phases: [0, 5 * scale, 10 * scale],
        },
      ]);
      assert.equal(body.faces.length, 2);
      assert.equal(AutoMovieGeometrySolidBody.ended(body, 0, "start"), false);
      assert.equal(AutoMovieGeometrySolidBody.ended(body, 0, "end"), false);

      const fullAtlas = AutoMovieGeometrySolidBody.atlas(body);
      assert.deepEqual(fullAtlas.index, [0, 1]);
      assert.equal(fullAtlas.atlas.faces.length, 2);
      const kept = fullAtlas.atlas.kept(0, 5 * scale, 5 * scale);
      assert.equal(kept.success && kept.value, true);
      const across = fullAtlas.atlas.across(0, 5 * scale, 5 * scale);
      assert.equal(across.success && across.value === null, true);

      const partialAtlas = AutoMovieGeometrySolidBody.atlas(body, 0);
      assert.deepEqual(partialAtlas.index, [1]);

      const drawn = AutoMovieGeometrySolidBody.draw(body);
      assert.equal(drawn.success, true);
      assert.ok(body.mesh.indices.length > 0);

      const published = AutoMovieGeometrySolidBody.publish(body);
      assert.equal(published.name, "box");
      assert.equal(published.faces.length, 2);
      assert.equal(published.faces[0]!.chain, "faceA");
    }
  });
});

test("maps an intact owner foot into the adjacent chart with each finding in order", () => {
  const failures: string[] = [];
  for (const size of [0.25, 8]) {
    const front: IAutoMovieSolidSurface = {
      name: "front", orientation: 1,
      jet: (u, v) => ({
        success: true,
        value: {
          p: [u, v, 0], u: [1, 0, 0], v: [0, 1, 0],
          uu: [0, 0, 0], uv: [0, 0, 0], vv: [0, 0, 0],
        },
      }),
    };
    const side: IAutoMovieSolidSurface = {
      name: "side", orientation: -1,
      jet: (u, v) => ({
        success: true,
        value: {
          p: [v, 0, u], u: [0, 0, 1], v: [1, 0, 0],
          uu: [0, 0, 0], uv: [0, 0, 0], vv: [0, 0, 0],
        },
      }),
    };
    const body = AutoMovieGeometrySolidBody.create("pair", [front, side].map((surface) => ({
      surface, stations: [0, size], phases: [0, 2 * size],
    })));
    const note = (path: string): IAutoMovieGeometryError => ({
      domain: "geometry", kind: "surface", severity: "warning",
      path, value: size, expected: "An exact boundary.",
      reason: "The seam was measured.", fix: "Use the generating outline.",
    });
    const along = note("side");
    const foot = note("foot");
    const cross = note("cross");
    const failed = { ...cross, severity: "error" } as const;
    const owner: IAutoMovieSolidCycle.ICycle = {
      kind: "island", chart: [[0, 0], [size, 0], [0, size]], vertices: [0, 1, 2],
      neighbours: [
        { face: 1, from: [0, 0], to: [0, size] },
        { face: -1, from: [size, 0], to: [0, size] },
        { face: -1, from: [0, size], to: [0, 0] },
      ],
      exact: {
        count: 3,
        kept: (u, v) => ({
          success: true, value: u >= 0 && v >= 0 && u + v <= size, warnings: [along],
        }),
        foot: (u, v) => ({
          success: true,
          value: { segment: 0, share: u / size, distance: -v },
          warnings: [foot],
        }),
        across: (_u, v, projection, neighbour) => {
          assert.equal(neighbour?.face, 1);
          assert.equal(projection?.segment, 0);
          if (v < -size) return { success: false, value: null, errors: [failed] };
          return {
            success: true,
            value: { u: 0, v: projection!.share * size },
            warnings: [cross],
          };
        },
      },
    };
    body.faces[0]!.cycles.push(owner);
    const { atlas } = AutoMovieGeometrySolidBody.atlas(body);
    const excluded = AutoMovieGeometrySolidBody.atlas(body, 1).atlas;
    body.faces[0]!.cycles.length = 0;
    const kept = atlas.kept(0, size / 2, 0);
    assert.ok(kept.success && kept.value);
    if (kept.warnings?.[0] !== along) failures.push("kept");
    const x = size / 4;
    for (const v of [-size, -2 * size, -size]) {
      const mapped = atlas.across(0, x, v);
      if (v < -size) {
        assert.ok(!mapped.success);
        assert.deepEqual(mapped.errors, [failed]);
      } else {
        assert.ok(mapped.success && mapped.value?.face === 1);
        assert.ok(nclose(mapped.value.u, 0, ulps(size, 1)));
        assert.ok(nclose(mapped.value.v, x, ulps(size, 1)));
      }
      const names = mapped.warnings?.map((entry) => entry.path) ?? [];
      const expected = v < -size ? "side,foot" : "side,foot,cross";
      if (names.join() !== expected) failures.push(expected + " -> " + names.join());
    }
    const open = excluded.across(0, x, -size);
    assert.ok(open.success && open.value === null);
    if (open.warnings?.map((entry) => entry.path).join() !== "side,foot")
      failures.push("excluded");
  }
  assert.deepEqual(failures, []);
});

test("retains the exact projector receiver and ordered findings through a rejected or open edge", (): void => {
  const plane: IAutoMovieSolidSurface = {
    name: "sheet", orientation: 1,
    jet: (u, v) => ({
      success: true, value: {
        p: [u, v, 0], u: [1, 0, 0], v: [0, 1, 0],
        uu: [0, 0, 0], uv: [0, 0, 0], vv: [0, 0, 0],
      },
    }),
  };
  const body = AutoMovieGeometrySolidBody.create("triangle", [
    { surface: plane, stations: [0, 1], phases: [0, 1] },
  ]);
  const inherited: IAutoMovieGeometryError = {
    domain: "geometry", kind: "surface", severity: "warning", path: "source",
    value: 0, expected: "An admitted point.", reason: "The source includes the seam.",
    fix: "Keep its original coordinates.",
  };
  const side: IAutoMovieGeometryError = { ...inherited, path: "side" };
  const foot: IAutoMovieGeometryError = { ...inherited, path: "projection" };
  const unavailable: IAutoMovieGeometryError = { ...foot, severity: "error" };
  const receivers: boolean[] = [];
  const owner: IAutoMovieSolidCycle.IExact = {
    count: 3,
    kept: (u, v) => ({ success: true, value: u >= 0 && v >= 0 && u + v <= 1, warnings: [side] }),
    foot(this: IAutoMovieSolidCycle.IExact, u, v) {
      receivers.push(this === owner);
      return v < -1
        ? { success: false, value: null, errors: [unavailable], warnings: [foot] }
        : { success: true, value: { segment: 0, share: u, distance: -v }, warnings: [foot] };
    },
    across: () => assert.fail("An open edge has no opposite chart."),
  };
  const face = body.faces[0]!;
  face.sourceAtlas = {
    face: 0, offset: 0,
    atlas: {
      name: "source", faces: [plane],
      kept: () => ({ success: true, value: true, warnings: [inherited] }),
      across: () => assert.fail("The source has no trim."),
    },
  };
  const chart: [number, number][] = [[0, 0], [1, 0], [0, 1]];
  face.cycles.push({
    kind: "island", chart, vertices: [0, 1, 2], exact: owner,
    neighbours: chart.map((from, i) => ({ face: -1, from, to: chart[(i + 1) % chart.length]! })),
  });
  const { atlas } = AutoMovieGeometrySolidBody.atlas(body);
  for (const v of [-1, -2, 0, -1]) {
    const result = atlas.across(0, 0.25, v);
    assert.equal(result.value, null);
    assert.equal(result.success, v >= -1);
    if (!result.success) assert.deepEqual(result.errors, [unavailable]);
    assert.deepEqual(result.warnings, v === 0 ? [inherited, side] : [inherited, side, foot]);
  }
  assert.deepEqual(receivers, [true, true, true]);
});

test("keeps source findings through remapping, a refusal and a removed neighbour", () => {
  const plane: IAutoMovieSolidSurface = {
    name: "page", orientation: 1,
    jet: (u, v) => ({
      success: true, value: {
        p: [u, v, 0], u: [1, 0, 0], v: [0, 1, 0],
        uu: [0, 0, 0], uv: [0, 0, 0], vv: [0, 0, 0],
      },
    }),
  };
  const adjacent = { ...plane, name: "extension" };
  const body = AutoMovieGeometrySolidBody.create("sheets", [
    { ...plane, name: "margin" }, plane, adjacent,
  ].map((surface) => ({ surface, stations: [0, 1], phases: [0, 1] })));
  const sample: IAutoMovieGeometryError = {
    domain: "geometry", kind: "surface", severity: "warning", path: "sample",
    value: 0, expected: "A trimmed coordinate.", reason: "The chart includes its edge.",
    fix: "Keep the original chart point.",
  };
  const crossing = { ...sample, path: "crossing" };
  const error = { ...sample, severity: "error", path: "edge" } as const;
  body.faces[1]!.sourceAtlas = {
    offset: 1, face: 0,
    atlas: {
      name: "two", faces: [plane, adjacent],
      kept: (i, u) => {
        assert.equal(i, 0);
        return { success: true, value: u >= 0, warnings: [sample] };
      },
      across: (i, u, v) => {
        assert.equal(i, 0);
        if (u < -1)
          return { success: false, value: null, errors: [error], warnings: [crossing] };
        return { success: true, value: { face: 1, u: 0, v }, warnings: [crossing] };
      },
    },
  };
  const failures: string[] = [];
  for (const without of [0, 2]) {
    const { atlas, index } = AutoMovieGeometrySolidBody.atlas(body, without);
    const i = index.indexOf(1);
    const kept = atlas.kept(i, 0, 1);
    assert.ok(kept.success && kept.value);
    if (kept.warnings?.[0] !== sample) failures.push("kept");
    for (const u of [-1, -2, 0, -1]) {
      const result = atlas.across(i, u, 1);
      if (u < -1) {
        assert.ok(!result.success);
        assert.deepEqual(result.errors, [error]);
      } else {
        assert.ok(result.success);
        assert.deepEqual(result.value, u === 0 || without === 2 ? null : { face: 1, u: 0, v: 1 });
      }
      const expected = u < 0 ? "sample,crossing" : "sample";
      if (result.warnings?.map((warning) => warning.path).join() !== expected)
        failures.push([without, u, expected].join("/"));
    }
  }
  assert.deepEqual(failures, []);
});
