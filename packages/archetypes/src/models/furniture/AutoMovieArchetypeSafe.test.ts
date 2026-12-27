import assert from "node:assert/strict";
import { test } from "vitest";

import { assertDetailSelection } from "../../internal/test/archetypes/assertDetailSelection";
import { assertDrawnBounds } from "../../internal/test/archetypes/assertDrawnBounds";
import { assertNear } from "../../internal/test/archetypes/assertNear";
import { prepareArchetype } from "../../internal/test/archetypes/prepareArchetype";
import { AutoMovieArchetypeSafe } from "./AutoMovieArchetypeSafe";

for (const params of [
  { hinge: "left", width: 0.45, height: 0.6, depth: 0.4, clearHeight: 0.5, clearWidth: 0.36,
    door: 0.06, wall: 0.04, handleHeight: 0.25, handleInset: 0.08, handleLength: 0.1,
    dialHeight: 0.4, shelves: 0, mass: 60 },
  { hinge: "right", width: 0.8, height: 1.6, depth: 0.66, clearHeight: 1.32, clearWidth: 0.6,
    door: 0.12, wall: 0.05, handleHeight: 0.9, handleInset: 0.16, handleLength: 0.16,
    dialHeight: 1.1, shelves: 3, mass: 490 },
] as const)
  test(`the ${params.hinge}-hinged safe has two outside hinges and ${params.shelves} shelves behind the frame`, () => {
    const detail = assertDetailSelection(
      (options) => AutoMovieArchetypeSafe.create({ ...params, ...options }), "door",
      [{ dial: [180] }, { handle: [90], door: [90] }],
    );
    const { height, width, depth, clearWidth, clearHeight, door, wall, shelves } = params;
    const { site } = prepareArchetype(detail.high);
    const sign = params.hinge === "right" ? 1 : -1;
    const edge = sign * clearWidth / 2;
    const rail = (height - clearHeight) / 2;
    assertNear(site("door").x, edge, "hinge axis");
    assertNear(site("dial").x, sign * params.handleInset - edge, "dial axis");
    const knuckles = detail.after("door").filter((p) => p.z > depth + door * 0.05);
    assert.ok(knuckles.length);
    assert.ok(knuckles.every((p) => Math.abs(p.x - edge) < door * 0.4));
    for (const at of [0.14, 0.8])
      assert.ok(knuckles.some((p) => Math.abs(p.y - rail - at * clearHeight) < door / 10));
    const half = width / 2 - wall;
    assertDrawnBounds(detail, "bottom", [-half, 0, wall], [half, wall, depth - door]);
    assert.equal([...detail.drawn].filter((name) => name.startsWith("shelf-")).length, shelves);
    for (let i = 1; i <= shelves; ++i) {
      const centre = wall + i * (height - 2 * wall) / (shelves + 1);
      assertDrawnBounds(detail, `shelf-${i}`, [-half, centre - 0.0075, wall], [half, centre + 0.0075, depth - door]);
      assertNear(site(`shelf${i}`).y, centre + 0.0075, "shelf surface");
    }
  });
