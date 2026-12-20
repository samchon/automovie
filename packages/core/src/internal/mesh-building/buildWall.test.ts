import { AutoMovieGeometryViolationCollector } from "@automovie/geometry";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieMesh, IAutoMovieWallOpening } from "@automovie/interface";

import { AutoMovieGeometryShapeValidationOperations as SharedShapeValidation } from "@automovie/geometry";
const appendMeshTopology = SharedShapeValidation.appendMeshTopology;

import { buildWall } from "./buildWall";

function assertClosed(mesh: IAutoMovieMesh): void {
  const collector = new AutoMovieGeometryViolationCollector();
  appendMeshTopology(mesh, "$input", collector, true);
  assert.deepEqual(collector.toValidation(), { success: true, value: null });
}

function requireWall(result: ReturnType<typeof buildWall>): IAutoMovieMesh {
  assert.ok(result.success, JSON.stringify(result));
  return result.value;
}

function assertRefused(result: ReturnType<typeof buildWall>, reason: RegExp): void {
  assert.ok(!result.success);
  assert.equal(result.value, null);
  assert.equal(result.errors[0]?.domain, "geometry");
  assert.match(result.errors[0]!.reason, reason);
}

// Signed volume; positive when every triangle winds counter-clockwise from outside.
function signedVolume(mesh: IAutoMovieMesh): number {
  const p = (i: number): number[] => mesh.positions.slice(3 * i, 3 * i + 3);
  let six: number = 0;
  for (let t: number = 0; t < mesh.indices!.length; t += 3) {
    const [a, b, c] = [p(mesh.indices![t]!), p(mesh.indices![t + 1]!), p(mesh.indices![t + 2]!)];
    six += a[0]! * (b[1]! * c[2]! - b[2]! * c[1]!) - a[1]! * (b[0]! * c[2]! - b[2]! * c[0]!) + a[2]! * (b[0]! * c[1]! - b[1]! * c[0]!);
  }
  return six / 6;
}

const opening = (id: string, x: number, y: number, width: number, height: number): IAutoMovieWallOpening => ({ id, x, y, width, height });

describe("buildWall", (): void => {
  test("builds a solid wall as one centred outward box", (): void => {
    const mesh: IAutoMovieMesh = requireWall(buildWall({ width: 4, height: 3, depth: 0.2, openings: [] }));
    assert.equal(mesh.positions.length, 24 * 3);
    assert.equal(mesh.indices!.length, 36);
    assert.ok(Math.abs(signedVolume(mesh) - 2.4) < 1e-12, `volume ${signedVolume(mesh)}`);
    const xs: number[] = mesh.positions.filter((_: number, at: number): boolean => at % 3 === 0);
    assert.ok(Math.abs(Math.min(...xs) + 2) <= 1e-12);
    assert.ok(Math.abs(Math.max(...xs) - 2) <= 1e-12);
    assert.equal(mesh.uvs, null);
  });

  test("cuts a window into eight standing cells with reveal faces only around the hole", (): void => {
    const mesh: IAutoMovieMesh = requireWall(buildWall({ width: 4, height: 3, depth: 0.2, openings: [opening("window", 1, 1, 2, 1)] }));
    // 8 cells x 2 depth faces, 12 outer edge faces and 4 reveal faces.
    assert.equal(mesh.indices!.length, (16 + 12 + 4) * 6);
    assert.ok(Math.abs(signedVolume(mesh) - 2) < 1e-12, `volume ${signedVolume(mesh)}`);
  });

  test("refuses bad dimensions, blank or repeated ids, escaping, overlapping, total and pinching openings", (): void => {
    const wall = (openings: IAutoMovieWallOpening[]): ReturnType<typeof buildWall> =>
      buildWall({ width: 3, height: 3, depth: 0.2, openings });
    assertRefused(buildWall({ width: 0, height: 3, depth: 0.2, openings: [] }), /^wall width must be > 0$/);
    assertRefused(wall([opening("", 0, 0, 1, 1)]), /^wall opening id must not be blank$/);
    assertRefused(wall([opening("   ", 0, 0, 1, 1)]), /^wall opening id must not be blank$/);
    assertRefused(wall([opening("a", 0, 0, 0, 1)]), /^wall opening\[0\] width must be > 0$/);
    assertRefused(wall([opening("a", 0, 0, 1, 1), opening("a", 2, 2, 1, 1)]), /^wall opening id "a" must be unique$/);
    assertRefused(wall([opening("a", 2.5, 0, 1, 1)]), /^wall opening "a" must stay inside the wall$/);
    assertRefused(wall([opening("a", 0, 0, 2, 2), opening("b", 1, 1, 2, 2)]), /^wall openings "a" and "b" overlap$/);
    assertRefused(wall([opening("a", 0, 0, 3, 3)]), /^wall openings remove the entire wall$/);
    assertRefused(wall([opening("a", 0, 0, 1, 1), opening("b", 1, 1, 1, 1)]), /^wall openings meet at \(1, 1\) and pinch the wall to a line$/);
  });

  test("refuses non-finite, overflow, sub-cell and unrepresentable wall or opening values", (): void => {
    const cases: Array<[ReturnType<typeof buildWall>, RegExp]> = [
      [buildWall({ width: NaN, height: 3, depth: 1, openings: [] }), /wall width must be finite/],
      [buildWall({ width: 3, height: Number.POSITIVE_INFINITY, depth: 1, openings: [] }), /wall height must be finite/],
      [buildWall({ width: 3, height: 3, depth: Number.NEGATIVE_INFINITY, openings: [] }), /wall depth must be finite/],
      [buildWall({ width: 3, height: 3, depth: -1, openings: [] }), /wall depth must be > 0/],
      [buildWall({ width: 1e-12, height: 3, depth: 1, openings: [] }), /wall width must span at least one mesh weld cell/],
      [buildWall({ width: Number.MAX_VALUE, height: 3, depth: 1, openings: [] }), /wall width must span a safe number of mesh weld cells/],
      [buildWall({ width: 3, height: 3, depth: 1, openings: [opening("a", 0, 0, Number.POSITIVE_INFINITY, 1)] }), /wall opening\[0\] width must be finite/],
      [buildWall({ width: 3, height: 3, depth: 1, openings: [opening("a", 0, 0, 1, NaN)] }), /wall opening\[0\] height must be finite/],
      [buildWall({ width: 3, height: 3, depth: 1, openings: [opening("a", 0, 0, 1, 1e-12)] }), /wall opening\[0\] height must span at least one mesh weld cell/],
      [buildWall({ width: 3, height: 3, depth: 1, openings: [opening("a", Number.MAX_VALUE, 0, Number.MAX_VALUE, 1)] }), /wall opening "a" must lie on safe mesh weld cells/],
    ];
    for (const [result, reason] of cases) assertRefused(result, reason);
  });

  test("returns the documented geometry finding shape for a refused opening", (): void => {
    const result = buildWall({
      width: 3,
      height: 3,
      depth: 1,
      openings: [opening("   ", 0, 0, 1, 1)],
    });
    assert.ok(!result.success);
    assert.deepEqual(result.errors, [
      {
        domain: "geometry",
        kind: "construction",
        severity: "error",
        path: "wall.openings[0].id",
        value: "   ",
        expected: "An admissible rectangular wall and opening layout.",
        reason: "wall opening id must not be blank",
        fix: "Give the wall opening a non-blank id.",
      },
    ]);
  });

  test("lets openings share an edge", (): void => {
    const mesh: IAutoMovieMesh = requireWall(buildWall({ width: 3, height: 3, depth: 1, openings: [opening("a", 0, 0, 1, 1), opening("b", 1, 0, 1, 1)] }));
    assert.ok(Math.abs(signedVolume(mesh) - 7) < 1e-12, `volume ${signedVolume(mesh)}`);
  });

  test("canonicalizes touching opening edges onto the shared weld lattice", (): void => {
    const wall = (x: number): IAutoMovieMesh =>
      requireWall(
        buildWall({
          width: 3,
          height: 3,
          depth: 1,
          openings: [
            opening("left", 0, 0, 0.9, 1),
            opening("right", x, 0, 0.1, 1),
          ],
        }),
      );
    const exact: IAutoMovieMesh = wall(0.9);
    for (const noisy of [0.9000000000000002, 0.8999999999999999]) {
      const mesh: IAutoMovieMesh = wall(noisy);
      assertClosed(mesh);
      assert.equal(mesh.positions.length, exact.positions.length);
      assert.ok(Math.abs(signedVolume(mesh) - 8) < 1e-12);
    }
  });

  test("canonicalizes an opening at a wall end in x and y and rounded far edges", (): void => {
    const wall = (
      x: number,
      y: number,
      width: number,
      height: number,
    ): IAutoMovieMesh =>
      requireWall(
        buildWall({
          width: 3,
          height: 3,
          depth: 1,
          openings: [opening("end", x, y, width, height)],
        }),
      );
    const exact: IAutoMovieMesh = wall(0, 0, 1, 1);
    for (const [x, y, width, height] of [
      [2.498001805406602e-16, 0, 1, 1],
      [0, -2.498001805406602e-16, 1, 1],
      [0, 0, 1, 1 + 2.220446049250313e-16],
      [0.9, 2.0000000000000004, 1, 0.9999999999999998],
      [2.0000000000000004, 0.9, 0.9999999999999998, 1],
      [0.1 + 0.2, 0, 0.6, 1],
    ] as const) {
      const mesh: IAutoMovieMesh = wall(x, y, width, height);
      assertClosed(mesh);
      assert.ok(Math.abs(signedVolume(mesh) - 9 + width * height) < 1e-12);
    }
    const atStart: IAutoMovieMesh = wall(2.498001805406602e-16, 0, 1, 1);
    assert.equal(atStart.positions.length, exact.positions.length);
    assert.ok(Math.abs(signedVolume(atStart) - 8) < 1e-12);
  });

  test("keeps distinct lattice cells apart and refuses a real overlap", (): void => {
    const wall = (x: number): ReturnType<typeof buildWall> =>
      buildWall({
        width: 3,
        height: 3,
        depth: 1,
        openings: [
          opening("left", 0, 0, 0.9, 1),
          opening("right", x, 0, 0.5, 1),
        ],
      });
    const gap: IAutoMovieMesh = requireWall(wall(0.9 + 2e-9));
    assertClosed(gap);
    assert.ok(signedVolume(gap) > signedVolume(requireWall(wall(0.9))));
    assertRefused(
      wall(0.9 - 2e-9),
      /^wall openings "left" and "right" overlap$/,
    );
  });

  test("canonicalizes wall extents and refuses non-finite or sub-cell dimensions", (): void => {
    const mesh: IAutoMovieMesh = requireWall(
      buildWall({
        width: 2.0000000000000004,
        height: 2,
        depth: 0.2,
        openings: [opening("window", 0.5, 0.5, 1, 1)],
      }),
    );
    assertClosed(mesh);
    for (const props of [
      { width: NaN, height: 2, depth: 0.2, openings: [] },
      { width: 2, height: Infinity, depth: 0.2, openings: [] },
      { width: 1e-12, height: 2, depth: 0.2, openings: [] },
      { width: 2, height: 2, depth: 0.2, openings: [opening("bad", 0, 0, 1e-12, 1)] },
      { width: 2, height: 2, depth: 0.2, openings: [opening("bad", NaN, 0, 1, 1)] },
    ])
      assert.equal(buildWall(props).success, false);
  });
});
