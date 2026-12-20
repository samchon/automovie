import { AutoMovieCoreEntity } from "@automovie/core";
import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieArchetypeBird } from "../../models/animals/wildlife/AutoMovieArchetypeBird";
import { requireArchetypeFixture } from "../../internal/seeded-parameters/requireArchetypeFixture";
import { archetypeExtent } from "../../internal/test/archetypes/archetypeExtent";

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

  test("lays the arm wing on Johnston's 45.4 mm humerus and 54.9 mm ulna at the band's middle", (): void => {
    const bird = requireArchetypeFixture(AutoMovieArchetypeBird.create({}));
    for (const side of SIDES) {
      const shoulder = bird.affordance(`${side}Shoulder`).frame.translation;
      const wrist = bird.affordance(`${side}Wrist`).frame.translation;
      assert.ok(
        Math.abs(Math.abs(wrist.x - shoulder.x) - (0.0454 + 0.0549)) <= 1e-12,
        side,
      );
    }
  });

  test("lays each hand wing under its arm wing and turns the wrist about the wings' normal", (): void => {
    const bird = requireArchetypeFixture(AutoMovieArchetypeBird.create({}));
    for (const side of SIDES) {
      assert.ok(
        archetypeExtent(bird, "y", [`${side}-hand-wing`]).high <=
          archetypeExtent(bird, "y", [`${side}-arm-wing`]).low + 1e-12,
        `${side} hand wing under the arm wing`,
      );
      const normal = AutoMovieGeometryQuaternion.rotateVector(
        bird.affordance(`${side}Wrist`).frame.rotation,
        { x: 0, y: 1, z: 0 },
      );
      assert.ok(Math.abs(Math.abs(normal.y) - 1) <= 1e-12, `${side} wrist axis`);
    }
  });

  test("raises each wing on a positive shoulder travel and sweeps each hand back on a positive wrist travel", (): void => {
    const prepared = AutoMovieCoreEntity.prepare(
      AutoMovieCoreEntity.fromModel(
        requireArchetypeFixture(AutoMovieArchetypeBird.create({})),
      ),
    );
    const root = {
      position: { x: 0, y: 0, z: 0 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
    };
    const rest = prepared.pose({ root, links: {}, travels: {} }).links;
    for (const side of SIDES) {
      const raised = prepared.pose({
        root,
        links: {},
        travels: { [`${side}Shoulder`]: 40 },
      }).links;
      assert.ok(
        raised[`${side}Wrist`]!.position.y >
          rest[`${side}Wrist`]!.position.y + 0.05,
        `${side} wrist rises`,
      );
      const tucked = prepared.pose({
        root,
        links: {},
        travels: { [`${side}Wrist`]: 60 },
      }).links;
      // The wrist frame's +X runs out along the hand; tucked, it points back.
      const along = AutoMovieGeometryQuaternion.rotateVector(
        tucked[`${side}Wrist`]!.rotation,
        { x: 1, y: 0, z: 0 },
      );
      assert.ok(along.z < -0.8, `${side} hand sweeps back: ${along.z}`);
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
