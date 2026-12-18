import { AutoMovieCoreEntity } from "@automovie/core";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieArchetypeBird } from "../../models/animals/wildlife/AutoMovieArchetypeBird";
import { requireArchetypeFixture } from "../../internal/seeded-parameters/requireArchetypeFixture";

const SIDES = ["left", "right"] as const;

describe("a pigeon", (): void => {
  test("reports a length, a span and a mass of nothing together", (): void => {
    const result = AutoMovieArchetypeBird.create({
      length: 0,
      span: 0,
      mass: 0,
    });
    assert.ok(!result.success, "admitted");
    assert.deepEqual(result.errors.map(({ path }) => path).sort(), [
      "length",
      "mass",
      "span",
    ]);
  });

  test("swings each shoulder 90 degrees each way and sweeps each wrist up to 90", (): void => {
    const bird = requireArchetypeFixture(AutoMovieArchetypeBird.create({}));
    for (const side of SIDES)
      for (const [joint, inside, outside] of [
        [`${side}Shoulder`, [-90, 90], [-91, 91]],
        [`${side}Wrist`, [0, 90], [-1, 91]],
      ] as const) {
        for (const travel of inside)
          assert.ok(
            bird.articulate({ [joint]: travel }).success,
            `${joint} at ${travel}`,
          );
        for (const travel of outside)
          assert.ok(
            !bird.articulate({ [joint]: travel }).success,
            `${joint} at ${travel}`,
          );
      }
  });

  test("is an entity whose legs have Johnston's bones and stand their soles on the floor", (): void => {
    const entity = AutoMovieCoreEntity.fromModel(
      requireArchetypeFixture(AutoMovieArchetypeBird.create({})),
    );
    const rest = AutoMovieCoreEntity.prepare(entity).pose({
      root: {
        position: { x: 0, y: 0, z: 0 },
        rotation: { x: 0, y: 0, z: 0, w: 1 },
      },
      links: {},
      travels: {},
    });
    assert.equal(entity.effectors.length, 2);
    for (const side of SIDES) {
      const chain = entity.effectors.find(
        ({ id }) => id === `${side}Foot`,
      )!.chain;
      assert.deepEqual(chain, [`${side}Knee`, `${side}Hock`, `${side}Foot`]);
      // The unseeded bird is the band's middle, so the measured bones are unscaled.
      for (const [step, length] of [0.0581, 0.0317].entries()) {
        const a = rest.links[chain[step]!]!.position;
        const b = rest.links[chain[step + 1]!]!.position;
        assert.ok(
          Math.abs(Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z) - length) <
            1e-12,
          `${side} bone ${step}`,
        );
      }
      assert.ok(Math.abs(rest.effectors[`${side}Foot`]!.position.y) < 1e-12);
    }
  });
});
