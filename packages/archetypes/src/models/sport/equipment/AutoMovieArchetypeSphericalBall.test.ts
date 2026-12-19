import assert from "node:assert/strict";
import { test } from "vitest";

import { requireArchetypeFixture } from "../../../internal/seeded-parameters/requireArchetypeFixture";
import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { AutoMovieArchetypeSphericalBall } from "./AutoMovieArchetypeSphericalBall";

test("rests every kind on the ground with its top at its diameter", (): void => {
  for (const kind of AutoMovieArchetypeSphericalBall.KINDS)
    for (const seed of [1, 2, 3]) {
      const ball = requireArchetypeFixture(
        AutoMovieArchetypeSphericalBall.create({ kind }, seed),
      );
      const height = archetypeExtent(ball, "y");
      const label: string = `${kind}@${seed}`;
      assert.ok(Math.abs(height.low) <= 1e-9, label);
      assert.ok(
        Math.abs(ball.affordance("top").frame.translation.y - height.high) <= 1e-9,
        label,
      );
      assert.ok(Math.abs(height.size - ball.dimensions.diameter!) <= 1e-9, label);
    }
});

test("rebounds each ball dropped from its rule's height into its rule's rebound band", (): void => {
  // FIBA Official Basketball Rules 2.4: dropped 1.8 m, 1.035 to 1.085 m back;
  // ITF Rules of Tennis Appendix I: 254 cm, 135 to 147 cm back; FIFA Quality
  // Programme: 2 m, 1.35 to 1.65 m back; ITTF T3: 305 mm, 240 to 265 mm back.
  // A ball leaving the floor at e times its impact speed rises e^2 of its drop.
  const rules = [
    ["basketball", 1.8, 1.035, 1.085],
    ["tennis", 2.54, 1.35, 1.47],
    ["football", 2, 1.35, 1.65],
    ["tableTennis", 0.305, 0.24, 0.265],
  ] as const;
  for (const [kind, drop, low, high] of rules)
    for (const seed of [1, 2, 3]) {
      const restitution: number | undefined = requireArchetypeFixture(
        AutoMovieArchetypeSphericalBall.create({ kind }, seed),
      ).body.restitution;
      assert.ok(restitution !== undefined, kind);
      const rebound: number = restitution * restitution * drop;
      assert.ok(
        rebound >= low && rebound <= high,
        `${kind}@${seed} rebounds ${rebound} m, outside ${low} to ${high} m`,
      );
    }
});

test("carries an authored restitution and rolling resistance for a staged grounder, and none unread", (): void => {
  const baseball = requireArchetypeFixture(
    AutoMovieArchetypeSphericalBall.create({
      kind: "baseball",
      restitution: 0.4,
      rolling: 0.03,
    }),
  );
  assert.equal(baseball.body.restitution, 0.4);
  assert.equal(baseball.body.contact?.rolling, 0.03);
  assert.equal(
    requireArchetypeFixture(
      AutoMovieArchetypeSphericalBall.create({ kind: "baseball" }),
    ).body.restitution,
    undefined,
  );
});
