import assert from "node:assert/strict";
import { test } from "vitest";

import { assertDetailSelection } from "../../internal/test/archetypes/assertDetailSelection";
import { assertDrawnBounds } from "../../internal/test/archetypes/assertDrawnBounds";
import { assertNear } from "../../internal/test/archetypes/assertNear";
import { prepareArchetype } from "../../internal/test/archetypes/prepareArchetype";
import { AutoMovieArchetypeHighChair } from "./AutoMovieArchetypeHighChair";

for (const [tray, width, depth, height] of [[false, 0.25, 0.22, 0.54], [true, 0.29, 0.26, 0.58]] as const)
  test(`the high chair ${tray ? "with" : "without"} a tray leaves the seat clear between its sides`, () => {
    const detail = assertDetailSelection((options) => AutoMovieArchetypeHighChair.create({
      ...options, tray, mass: 7, seatWidth: width, seatDepth: depth, seatHeight: height,
      shell: 0.02, height: 0.9, sideHeight: 0.18,
    }), "seat", []);
    const x = width / 2;
    const z = depth / 2;
    const base = height - 0.02;
    const rim = height + 0.18;
    assertDrawnBounds(detail, "seat", [-x, base, -z], [x, height, z]);
    assertDrawnBounds(detail, "side-left", [x, base, -z], [x + 0.02, rim, z]);
    assertDrawnBounds(detail, "side-right", [-x - 0.02, base, -z], [-x, rim, z]);
    assertDrawnBounds(detail, "back", [-x - 0.02, base, -z - 0.02], [x + 0.02, 0.9, -z]);
    for (const i of [1, 2, 3, 4]) assert.ok(detail.drawn.has(`leg-${i}`));
    const { model, site } = prepareArchetype(detail.high);
    assertNear(site("seat").z, z, "front of seat");
    assert.equal(model.affordances.some(({ id }) => id === "top"), tray);
    assert.equal(detail.drawn.has("tray"), tray);
    if (!tray) return;
    const rear = 0.14 - z;
    assertDrawnBounds(detail, "tray", [-0.25, rim, rear], [0.25, rim + 0.015, rear + 0.3]);
    assertNear(site("top").y, rim + 0.015, "tray lip");
    assert.ok(detail.after("tray").some((p) => Math.abs(p.y - rim - 0.7 * 0.015) < 1e-9));
  });
