import type { IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieArchetypeTableware } from "../../models/props/household/AutoMovieArchetypeTableware";
import { assertDetailNear } from "../test/archetypes/assertDetailNear";
import { TABLEWARE_MODELS } from "./TABLEWARE_MODELS";
import { TABLEWARE_REFERENCE } from "./TABLEWARE_REFERENCE";

type Points = readonly IAutoMovieVector3[];

const reach = (points: Points, axis: "x" | "z"): number =>
  Math.max(...points.map((point) => point[axis])) - Math.min(...points.map((point) => point[axis]));
const level = (points: Points, y: number): Points => points.filter((point) => Math.abs(point.y - y) <= 1e-9);

for (const model of ["sidePlate", "dinnerPlate"] as const)
  test(`high detail stands ${model} on a ring and rounds its rim`, () => {
    const points = assertDetailNear(
      (options) => AutoMovieArchetypeTableware.create({
        kind: "plate", model, ...AutoMovieArchetypeTableware.REFERENCE.plate, ...options,
      }),
      ["well", "plate"],
      0.004,
    );
    const { diameter, height } = TABLEWARE_MODELS.plate[model];
    assert.ok(Math.abs(reach(points("plate"), "x") - diameter) <= 1e-9);
    assert.ok(reach(level(points("plate"), height), "x") < diameter);
    // The floor does not lie on the table inside its ring.
    const inside = points("well").filter(({ x, z }) => Math.hypot(x, z) < 0.4 * reach(points("well"), "x"));
    assert.ok(inside.length > 0 && inside.every(({ y }) => y > 1e-4));
  });

test("high detail draws the wall of a platter in one curve with round corners", () => {
  const { length, width, height } = TABLEWARE_MODELS.platter.serving27;
  const plate = assertDetailNear(
    (options) => AutoMovieArchetypeTableware.create({
      kind: "platter", model: "serving27", ...AutoMovieArchetypeTableware.REFERENCE.platter, ...options,
    }),
    ["plate"],
    0.02,
  )("plate");
  assert.ok(Math.abs(reach(plate, "x") - length) <= 1e-9);
  assert.ok(Math.abs(reach(plate, "z") - width) <= 1e-9);
  // The lip is a third narrower than the wall on both of its sides.
  assert.ok(reach(level(plate, height), "x") < length);
  const { corner } = TABLEWARE_REFERENCE.platter;
  const quarter = plate.filter(({ x, y, z }) =>
    y >= 0.94 * height - 1e-9 && x > 0.5 * length - corner + 1e-9 && z > 0.5 * width - corner + 1e-9);
  assert.ok(quarter.length >= 3);
  for (const { x, z } of quarter)
    assert.ok(Math.hypot(x - 0.5 * length + corner, z - 0.5 * width + corner) <= corner * 1.001);
});
