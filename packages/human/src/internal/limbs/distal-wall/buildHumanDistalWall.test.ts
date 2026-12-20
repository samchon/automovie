import { nclose, throwsError } from "@automovie/config";
import { AutoMovieGeometryViewChain } from "@automovie/geometry";
import type { IAutoMovieViewChain } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { humanConicSectionResolve } from "../../conic/conic-section/humanConicSectionResolve";
import type { IHumanDistalSection } from "./IHumanDistalSection";
import { buildHumanDistalWall } from "./buildHumanDistalWall";

test("one changed breadth affects only the transverse reach at its own station", (): void => {
  function read(breadth: number, index: number): IAutoMovieViewChain.ISection {
    const wall: ReturnType<typeof buildHumanDistalWall> = buildHumanDistalWall([
      { stationMm: 0, depth: 12, breadth: 8 },
      { stationMm: 20, depth: 10, breadth },
    ]);
    return AutoMovieGeometryViewChain.of(humanConicSectionResolve(
      wall.values.map((field: number[]): number => field[index]!), wall.layout,
    ).input);
  }
  const first: IAutoMovieViewChain.ISection = read(14, 0);
  const last: IAutoMovieViewChain.ISection = read(14, 1);
  const tolerance: number = 64 * Number.EPSILON;
  assert.ok(nclose(AutoMovieGeometryViewChain.radius(first, Math.PI / 2), 4, tolerance));
  assert.ok(nclose(AutoMovieGeometryViewChain.radius(last, Math.PI / 2), 7, tolerance));
  assert.ok(nclose(AutoMovieGeometryViewChain.radius(last, 0), 5, tolerance));
  assert.ok(nclose(AutoMovieGeometryViewChain.radius(read(8, 1), 0), 5, tolerance));
});

test("two calipers and a diagonal recover a translated sheared circle on either arc layout", (): void => {
  // Image of the unit circle under (4x, 2x + 3y) + (1/4, -1/2).
  // Projecting the two columns on the diagonal gives width sqrt(90).
  const ellipse: IHumanDistalSection = {
    stationMm: 0,
    depth: 8,
    breadth: 2 * Math.sqrt(13),
    centre: [0.25, -0.5],
    diagonal: Math.sqrt(90),
  };
  for (const split of [false, true]) {
    const wall: ReturnType<typeof buildHumanDistalWall> = buildHumanDistalWall([
      ellipse,
      {
        stationMm: 25,
        depth: 10,
        breadth: 6,
        contour: split
          ? {
              contacts: [0, 0, 0, 0],
              medians: [0.41, 0.4, 0.43, 0.42],
              shoulders: [0.4, 0.5, 0.5, 0.4, 0.4, 0.5, 0.4, 0.5],
            }
          : undefined,
      },
    ]);
    const chain: IAutoMovieViewChain.ISection = AutoMovieGeometryViewChain.of(
      humanConicSectionResolve(
        wall.values.map((field: number[]): number => field[0]!),
        wall.layout,
      ).input,
    );
    for (let i: number = 0; i < 32; ++i) {
      const phase: number = (Math.PI * i) / 16;
      const radius: number = AutoMovieGeometryViewChain.radius(chain, phase);
      const x: number = (radius * Math.cos(phase) - 0.25) / 4;
      const y: number = (radius * Math.sin(phase) + 0.5 - 2 * x) / 3;
      // Allow roundoff in the polar intersection and inverse affine map.
      assert.ok(nclose(x * x + y * y, 1, 128 * Number.EPSILON));
    }
  }
});

test("measured asymmetric contacts preserve the caliper box and physical units", (): void => {
  const section: IHumanDistalSection = {
    stationMm: 2,
    depth: 17,
    breadth: 12,
    centre: [0.5, -1],
    contour: {
      contacts: [1, 1.5, -1, -2.5],
      shoulders: [0.4, 0.3, 0.45, 0.35],
    },
  };
  const wall: ReturnType<typeof buildHumanDistalWall> = buildHumanDistalWall(
    [section, { ...section, stationMm: 7, breadth: 20 }],
    2,
  );
  for (const i of [0, 1]) {
    const chain: IAutoMovieViewChain.IInput = humanConicSectionResolve(
      wall.values.map((field: number[]): number => field[i]!),
      wall.layout,
    ).input;
    // Exact integer and half-division readings, no spline evaluation.
    assert.deepStrictEqual(chain.points, [
      [4.5, 0],
      [1, i === 0 ? 2.5 : 4.5],
      [-4, -1],
      [-1, i === 0 ? -3.5 : -5.5],
    ]);
  }
});

test("rejects impossible or unrepresentable measurements before lofting", (): void => {
  const a: IHumanDistalSection = { stationMm: 0, depth: 10, breadth: 10 };
  const b: IHumanDistalSection = { ...a, stationMm: 1 };
  for (const diagonal of [NaN, Infinity, 0, 15])
    assert.ok(throwsError(() => buildHumanDistalWall([a, { ...b, diagonal }]), "ellipse"));
  assert.ok(throwsError(() => buildHumanDistalWall([a, { ...b, diagonal: 14 }]), "guide"));
  assert.ok(throwsError(() => buildHumanDistalWall([a, a]), "stations"));
  assert.ok(throwsError(() => buildHumanDistalWall([a, b], Number.MIN_VALUE), "representable"));
  assert.ok(throwsError(() => buildHumanDistalWall([a, { ...b, centre: [5, 0] }]), "enclose"));
  assert.ok(throwsError(() => buildHumanDistalWall([a, { ...b, centre: [4, 4] }]), "enclose"));
  assert.ok(
    throwsError(
      () => buildHumanDistalWall([
        a,
        {
          ...b,
          contour: {
            contacts: [0, 0, 0, 0],
            shoulders: [0.4, 0.4, NaN, 0.4],
          },
        },
      ]),
      "share",
    ),
  );
});
