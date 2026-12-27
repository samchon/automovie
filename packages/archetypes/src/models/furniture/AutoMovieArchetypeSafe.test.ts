import assert from "node:assert/strict";
import { test } from "vitest";

import { assertDetailSelection } from "../../internal/test/archetypes/assertDetailSelection";
import { assertDetailSurface } from "../../internal/test/archetypes/assertDetailSurface";
import { assertDrawnBounds } from "../../internal/test/archetypes/assertDrawnBounds";
import { assertNear } from "../../internal/test/archetypes/assertNear";
import { prepareArchetype } from "../../internal/test/archetypes/prepareArchetype";
import { requireArchetypeFixture } from "../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypeSafe } from "./AutoMovieArchetypeSafe";

for (const params of [
  { hinge: "left", width: 0.45, height: 0.6, depth: 0.4, clearHeight: 0.5, clearWidth: 0.36,
    door: 0.06, wall: 0.04, handleHeight: 0.25, handleInset: 0.08, handleLength: 0.1,
    dialHeight: 0.4, shelves: 0, mass: 60 },
  { hinge: "left", width: 0.45, height: 0.6, depth: 0.4, clearHeight: 0.5, clearWidth: 0.36,
    door: 0.18, wall: 0.04, handleHeight: 0.25, handleInset: 0.08, handleLength: 0.1,
    dialHeight: 0.4, shelves: 1, mass: 90 },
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
    const { reader, site } = prepareArchetype(detail.high, { tables: ["pose", "mesh"] });
    const sign = params.hinge === "right" ? 1 : -1;
    const edge = sign * clearWidth / 2;
    const rail = (height - clearHeight) / 2;
    assertNear(site("door").x, edge, "hinge axis");
    assertNear(site("door").z, depth, "hinge plane");
    assertNear(site("dial").x, sign * params.handleInset - edge, "dial axis");
    const plate = detail.detailed.find((part) => part.name === "door");
    assert.ok(plate && plate.geometry.type === "mesh");
    // No two bodies of this door share an edge, even at a groove corner.
    assertDetailSurface(plate.geometry.mesh, plate.id, false);
    const face = detail.after("door");
    const unit = Math.min(door, 0.4 * clearWidth, 0.4 * clearHeight);
    for (const inset of [unit, 1.12 * unit])
      for (const x of [inset - clearWidth / 2, clearWidth / 2 - inset])
        for (const y of [rail + inset, height - rail - inset])
          for (const z of [depth, depth - 0.05 * door]) {
            const distances = face.map((p) => Math.max(Math.abs(p.x - x), Math.abs(p.y - y), Math.abs(p.z - z)));
            assertNear(Math.min(...distances), 0, `groove corner at ${x}, ${y}, ${z}`);
          }
    const knuckles = face.filter((p) => p.z > depth + door * 0.05);
    assert.ok(knuckles.length);
    assert.ok(knuckles.every((p) => Math.abs(p.x - edge) < door * 0.4));
    const opened = requireArchetypeFixture(reader.read({
      type: "mesh", part: plate.id, state: { handle: [90], door: [90] },
    })).mesh.positions;
    const moved = Array.from({ length: opened.length / 3 }, (_, i) => ({
      x: opened[3 * i]!, y: opened[3 * i + 1]!, z: opened[3 * i + 2]!,
    }));
    // The door must actually swing while both ends of each pin stay on its axis.
    assertNear(Math.max(...moved.map((p) => p.z)), depth + clearWidth, "open door edge");
    const length = Math.min(door, clearWidth, 0.2 * clearHeight);
    for (const at of [0.14, 0.8]) {
      const start = rail + at * clearHeight;
      assert.ok(knuckles.some((p) => Math.abs(p.y - rail - at * clearHeight) < door / 10));
      const barrel = knuckles.filter((p) => (p.y < height / 2) === (at < 0.5));
      assertNear(Math.min(...barrel.map((p) => p.y)), start, "hinge foot");
      assertNear(Math.max(...barrel.map((p) => p.y)), start + length, "hinge end");
      for (const y of [start, start + length])
        for (const points of [face, moved]) {
          const distances = points.map((p) => Math.max(Math.abs(p.x - edge), Math.abs(p.y - y), Math.abs(p.z - depth)));
          assertNear(Math.min(...distances), 0, "hinge cap centre");
        }
      const radii = barrel.map(({ x, z }) => Math.sqrt((x - edge) ** 2 + (z - depth) ** 2));
      assertNear(Math.max(...radii), 0.18 * door, "barrel radius");
    }
    const half = width / 2 - wall;
    assertDrawnBounds(detail, "bottom", [-half, 0, wall], [half, wall, depth - door]);
    assert.equal([...detail.drawn].filter((name) => name.startsWith("shelf-")).length, shelves);
    for (let i = 1; i <= shelves; ++i) {
      const centre = wall + i * (height - 2 * wall) / (shelves + 1);
      assertDrawnBounds(detail, `shelf-${i}`, [-half, centre - 0.0075, wall], [half, centre + 0.0075, depth - door]);
      assertNear(site(`shelf${i}`).y, centre + 0.0075, "shelf surface");
    }
  });
