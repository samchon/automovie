import { AutoMovieGeometryMath as M } from "@automovie/geometry";
import assert from "node:assert/strict";
import { test } from "vitest";

import { HUMAN_SQUARE_LIMITS } from "./HUMAN_SQUARE_LIMITS";
import { HUMAN_TAPE_DIRECTIONS } from "./HUMAN_TAPE_DIRECTIONS";
import { HUMAN_TRUNK_FORM } from "./HUMAN_TRUNK_FORM";
import type { IHumanLimbForm } from "./IHumanLimbForm";
import { fitHumanLimb } from "./fitHumanLimb";
import { shapeHumanLimb } from "./shapeHumanLimb";
import { spanHumanSkin } from "./spanHumanSkin";
import { tapeHumanSkin } from "./tapeHumanSkin";

/** Unequal half axes keep the diagonal of the unit circle away from 45 degrees in the drawing. */
const WIDTH: number = 150;
const DEPTH: number = 120;
const form = (square: number): IHumanLimbForm => ({
  hip: HUMAN_TRUNK_FORM.hip,
  reach: { from: 0, root: 0, to: 2, depth: 0 },
  swellings: {},
  stations: [0, 1, 2].map((place) => ({
    place, girth: {}, ratio: DEPTH / WIDTH, side: 0, front: 0, square,
    ...(place === 1 && { section: "waist" as const }),
  })),
});

const section = (square: number): shapeHumanLimb.ISkin =>
  shapeHumanLimb(form(square), Array.from({ length: 3 }, () => (WIDTH + DEPTH) / 2), {});

test.each([HUMAN_SQUARE_LIMITS[0], -0.2, -0.125, -0.05, 0])(
  "the tape touches every corner of the unmarked trunk at squareness %s",
  (square): void => {
    const skin = section(square);
    const point = M.atan2(DEPTH, WIDTH) * 180 / Math.PI;
    const diagonal = M.hypot(WIDTH, DEPTH) * (1 + square) / Math.SQRT2;
    assert.ok(Math.abs(skin.radius(1, point) - diagonal) < 1e-9);
    const { radii } = skin.sample(1);
    assert.ok(Math.abs(spanHumanSkin(radii, 0) - 2 * WIDTH) < 1e-9);
    assert.ok(Math.abs(spanHumanSkin(radii, 90) - 2 * DEPTH) < 1e-9);
    const points = HUMAN_TAPE_DIRECTIONS.map(({ cos, sin }, i) =>
      [cos * radii[i]!, sin * radii[i]!] as const);
    for (let i = 0; i < points.length; ++i) {
      const [x, y] = points[i]!;
      const [a, b] = points.at(i - 1)!;
      const [c, d] = points[(i + 1) % points.length]!;
      assert.ok((x - a) * (d - y) > (y - b) * (c - x), `hollow at ${i} degrees`);
    }
  },
);

test("the trunk tape increases through the ellipse from one corner limit to the other", (): void => {
  const tapes = [HUMAN_SQUARE_LIMITS[0], -0.2, -0.1, -1e-6, 0, 1e-6, 0.1, 0.2, HUMAN_SQUARE_LIMITS[1]]
    .map((square) => tapeHumanSkin(section(square).sample(1).radii));
  for (let i = 1; i < tapes.length; ++i) assert.ok(tapes[i]! > tapes[i - 1]!);
  assert.ok(tapes[5]! - tapes[3]! < 0.001);
});

test("the tangent around the trunk tends to that of the ellipse from either side", (): void => {
  const slope = (skin: shapeHumanLimb.ISkin, turn: number): number =>
    (skin.radius(1, turn + 0.01) - skin.radius(1, turn - 0.01)) / 0.02;
  const ellipse = section(0);
  for (const skin of [section(-1e-6), section(1e-6)])
    for (const turn of [0, 15, 30, 45, 60, 75, 90])
      assert.ok(Math.abs(slope(skin, turn) - slope(ellipse, turn)) < 1e-5);
});

test("the three readings recover an inward trunk section from a round starting form", (): void => {
  const actual = section(-0.18);
  const tape = tapeHumanSkin(actual.sample(1).radii);
  const fitted = fitHumanLimb(form(0), {
    girths: [tape, tape, tape], swellings: {}, sections: { 1: [2 * WIDTH, 2 * DEPTH] },
  }, (name, _, asked, drawn) => assert.fail(`${name}: ${drawn} for ${asked}`));
  const radius = (direction: number): number => fitted.radius(1, direction);
  assert.ok(Math.abs(tapeHumanSkin(radius) - tape) < 0.01);
  for (let turn = 0; turn < 360; ++turn)
    assert.ok(Math.abs(radius(turn) - actual.radius(1, turn)) < 0.1, `${turn} degrees`);
});
