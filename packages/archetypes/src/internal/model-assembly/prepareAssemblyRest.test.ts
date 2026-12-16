import assert from "node:assert/strict";
import { test } from "vitest";
import type { IAutoMovieTransform } from "@automovie/interface";

import { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { archetypeBoxCorners } from "../test/archetypes/archetypeBoxCorners";
import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import { requireArchetypeFixture } from "../seeded-parameters/requireArchetypeFixture";
import { prepareAssemblyRest } from "./prepareAssemblyRest";

const size = { x: 1, y: 1, z: 1 };
const origin = { x: 0, y: 0, z: 0 };
const atRest: IAutoMovieTransform = {
  translation: origin,
  rotation: { x: 0, y: 0, z: 0, w: 1 },
  scale: size,
};

function prototypeMember() {
  const archetype = new AutoMovieArchetypeBuilder<"constructor", never>({
    name: "block",
    material: "wood",
    draw: new AutoMovieArchetypeDrawSession<never>("block", {}, undefined),
  })
    .box("__proto__", size, origin, { surface: "rubber" })
    .affordance({ id: "constructor", kind: "surface", extent: null, frame: atRest })
    .build(4);
  return requireArchetypeFixture(prepareAssemblyRest("unit", "block", "block", {
    ["__proto__"]: { archetype, placement: atRest },
  }));
}

test("a member's prototype-named sites do not supply inherited travel", (): void => {
  const [rest, state] = prototypeMember();
  assert.deepEqual(state, {});
  assert.equal(rest.surfaces["__proto__/__proto__"], "rubber");
  assert.equal(rest.affordances[0]!.id, "__proto__/constructor");
});

test("direct construction rejects duplicate contacts and part IDs", (): void => {
  const [rest] = prototypeMember();
  assert.throws(() => new AutoMovieArchetype({
    ...rest, affordances: [...rest.affordances, ...rest.affordances],
  }), /affordance.*constructor/);
  assert.throws(() => new AutoMovieArchetype({
    ...rest, parts: [...rest.parts, ...rest.parts],
  }), /part.*__proto__/);
});

test("shares each member's convex cell under its prefixed id at the member's placement", (): void => {
  const panel = new AutoMovieArchetypeBuilder<never, never>({
    name: "panel",
    material: "steel",
    draw: new AutoMovieArchetypeDrawSession<never>("panel", {}, undefined),
  })
    .convex("cell", archetypeBoxCorners({ x: 0.4, y: 2, z: 0.2 }), { x: 1, y: 1, z: 0 })
    .build(4);
  // A quarter turn about Y carries the cell's (1, 1, 0) to (0, 1, -1) before the move.
  const placement: IAutoMovieTransform = {
    translation: { x: 7, y: 0, z: 5 },
    rotation: { x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 },
    scale: size,
  };
  const assembled: AutoMovieArchetype.IProps<never, never> = requireArchetypeFixture(
    prepareAssemblyRest("unit", "panels", "panels", { panel: { archetype: panel, placement } }),
  )[0];
  const cell = panel.convexCells.get("cell");
  assert.equal(assembled.cells?.get("panel/cell"), cell);
  const part = assembled.parts.find((candidate): boolean => candidate.id === "panel/cell")!;
  assert.equal(part.geometry, cell!.geometry);
  const at = part.transform!.translation;
  assert.ok(Math.hypot(at.x - 7, at.y - 1, at.z - 4) <= 1e-12, JSON.stringify(at));
});

test("adopts the heavier member's acoustic class in either member order", (): void => {
  const cover = new AutoMovieArchetypeBuilder<never, never>({
    name: "wood cover",
    material: "wood",
    draw: new AutoMovieArchetypeDrawSession<never>("block", {}, undefined),
  })
    .box("wood", size, origin)
    .build(2);
  const ballast = new AutoMovieArchetypeBuilder<never, never>({
    name: "metal ballast",
    material: "steel",
    draw: new AutoMovieArchetypeDrawSession<never>("block", {}, undefined),
  })
    .box("steel", size, origin)
    .build(7);

  const light = { archetype: cover, placement: atRest };
  const heavy = {
    archetype: ballast,
    placement: { ...atRest, translation: { x: 2, y: 0, z: 0 } },
  };
  assert.equal(cover.acoustic, "wood");
  assert.equal(ballast.acoustic, "metal");
  for (const members of [{ light, heavy }, { heavy, light }]) {
    const assembled: AutoMovieArchetype.IProps<never, never> =
      requireArchetypeFixture(prepareAssemblyRest("unit", "block", "mixed block", members))[0];
    assert.equal(assembled.properties.mass, 9);
    assert.equal(assembled.acoustic, "metal");
  }
});
