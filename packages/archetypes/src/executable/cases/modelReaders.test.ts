import assert from "node:assert/strict";
import { test } from "vitest";

import { requireArchetypeFixture } from "../../internal/seeded-parameters/requireArchetypeFixture";
import { AutoMovieArchetypeDoor } from "../../models/architecture/building/AutoMovieArchetypeDoor";
import { AutoMovieArchetypeJerseyBarrier } from "../../models/architecture/structure/AutoMovieArchetypeJerseyBarrier";
import { AutoMovieArchetypeDrinkware } from "../../models/props/container/AutoMovieArchetypeDrinkware";
import { AutoMovieArchetypeBow } from "../../models/weapons/AutoMovieArchetypeBow";

test("parts a broken bottle and door into pieces that keep the mass and the blow's momentum", (): void => {
  const momentum = { x: 0, y: 0, z: 2 };
  for (const [model, energy] of [
    [
      requireArchetypeFixture(
        AutoMovieArchetypeDrinkware.create({ kind: "beerBottle", fill: 1 }),
      ),
      30,
    ],
    [
      requireArchetypeFixture(
        AutoMovieArchetypeDoor.create({ kind: "hinged" }),
      ),
      80,
    ],
  ] as const) {
    const split = requireArchetypeFixture(
      model.broken({ energy, momentum }),
    )!;
    const pieces = [
      split.remainder!,
      ...split.fragments.map(({ archetype }) => archetype),
    ];
    near(
      pieces.reduce((sum, piece) => sum + piece.body.mass, 0),
      model.body.mass,
      `${model.id} mass`,
    );
    assert.deepEqual(
      pieces.flatMap(({ parts }) => parts.map(({ id }) => id)).sort(),
      model.parts.map(({ id }) => id).sort(),
    );
    // Every piece leaves with one velocity, so together they carry the blow.
    near(split.velocity.x, 0, `${model.id} across`);
    near(split.velocity.z * model.body.mass, momentum.z, `${model.id} along`);
  }
});

test("breaks a bottle and a door only from their declared energy up", (): void => {
  const momentum = { x: 0, y: 0, z: 2 };
  const bottle = (fill: number) =>
    requireArchetypeFixture(
      AutoMovieArchetypeDrinkware.create({ kind: "beerBottle", fill }),
    );
  const door = requireArchetypeFixture(
    AutoMovieArchetypeDoor.create({ kind: "hinged" }),
  );
  for (const [model, threshold] of [
    [bottle(0), 40],
    [bottle(1), 30],
    [door, 80],
  ] as const) {
    const at = (energy: number) =>
      requireArchetypeFixture(model.broken({ energy, momentum }));
    assert.equal(at(threshold - 1), null, `${model.id} below ${threshold}`);
    assert.ok(at(threshold)?.remainder, `${model.id} at ${threshold}`);
  }

  // A blow cannot spend negative energy, nor carry more momentum than the
  // energy it brings can move the pieces with.
  for (const [energy, z] of [
    [-1, 2],
    [30, 1000],
  ] as const)
    assert.ok(
      !bottle(1).broken({ energy, momentum: { x: 0, y: 0, z } }).success,
      `${energy} J with ${z} kg m/s`,
    );

  // What stays of the bottle keeps its grasp at the neck and loses the body's.
  const split = requireArchetypeFixture(
    bottle(1).broken({ energy: 30, momentum }),
  )!;
  const kept: string[] = split.remainder!.affordances.map(({ id }) => id);
  for (const id of ["neck", "mouth", "lip"]) assert.ok(kept.includes(id), id);
  assert.ok(!kept.includes("body"));

  // A fill with no declared energy, and a mug, never break.
  for (const model of [
    bottle(0.5),
    requireArchetypeFixture(
      AutoMovieArchetypeDrinkware.create({ kind: "mug" }),
    ),
  ])
    assert.equal(
      requireArchetypeFixture(model.broken({ energy: 1000, momentum })),
      null,
      model.id,
    );
});

test("reads a measured friction for a part's surface and refuses an unmeasured pair", (): void => {
  const crossbow = requireArchetypeFixture(
    AutoMovieArchetypeBow.create({ kind: "crossbow" }),
  );
  const part = (material: string): string =>
    crossbow.parts.find(({ id }) => crossbow.surface(id) === material)!.id;
  // OpenStax University Physics, Table 6.1: dry steel on steel, 0.6 and 0.3.
  const pair = requireArchetypeFixture(
    crossbow.friction(part("steel"), "steel"),
  );
  assert.equal(pair.static, 0.6);
  assert.equal(pair.kinetic, 0.3);

  const unmeasured = crossbow.friction(part("steel"), "glass");
  assert.ok(!unmeasured.success);
  assert.equal(unmeasured.errors[0]!.value, "glass");
  assert.ok(unmeasured.errors[0]!.path.endsWith("friction"));
});

/** A barrier: one top surface of a stated size and a stated mass. */
function barrier() {
  return requireArchetypeFixture(
    AutoMovieArchetypeJerseyBarrier.create({ length: 3 }, 4),
  );
}

function near(actual: number, expected: number, label: string): void {
  assert.ok(
    Math.abs(actual - expected) <= 1e-9 * Math.max(1, Math.abs(expected)),
    `${label}: ${actual}, ${expected} expected`,
  );
}

test("reads a surface's site over its extent, its middle when unstated", (): void => {
  const model = barrier();
  const contact = model.affordance("top");
  const middle = model.site("top").translation;
  near(middle.x, contact.frame.translation.x, "middle x");
  near(middle.z, contact.frame.translation.z, "middle z");
  const from = model.site("top", 0, 0).translation;
  const to = model.site("top", 1, 1).translation;
  near(Math.abs(to.x - from.x), contact.width!, "across");
  near(Math.abs(to.z - from.z), contact.depth!, "deep");
  near(to.y, from.y, "level");
  assert.ok(!model.siteResult("top", 2, 0).success);
});

test("adds its mass times the square of a line's offset to its moment", (): void => {
  const model = barrier();
  const about = (z: number): number =>
    requireArchetypeFixture(
      model.moment({ x: 0, y: 0, z }, { x: 1, y: 0, z: 0 }),
    );
  // Parallel lines a metre apart, as the parallel-axis theorem relates them.
  near(
    about(-1) + about(1) - 2 * about(0),
    2 * model.body.mass,
    "parallel axis",
  );
});
