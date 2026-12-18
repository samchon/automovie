import assert from "node:assert/strict";
import { test } from "vitest";

import { requireArchetypeFixture } from "../../internal/seeded-parameters/requireArchetypeFixture";
import { AutoMovieArchetypeDoor } from "../../architecture/building/AutoMovieArchetypeDoor";
import { AutoMovieArchetypeJerseyBarrier } from "../../architecture/structure/AutoMovieArchetypeJerseyBarrier";
import { AutoMovieArchetypeDrinkware } from "../../props/container/AutoMovieArchetypeDrinkware";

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
