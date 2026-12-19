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

test("returns each ball at the square root of its rule's rebound over its drop", (): void => {
  // FIBA Official Basketball Rules 2.4: dropped 1.8 m, 1.035 to 1.085 m back;
  // ITF Rules of Tennis Appendix I: 254 cm, 135 to 147 cm back; FIFA Quality
  // Programme: 2 m, 1.35 to 1.65 m back; ITTF T3: 305 mm, 240 to 265 mm back.
  const rules = [
    ["basketball", (1.035 + 1.085) / 2, 1.8],
    ["tennis", (1.35 + 1.47) / 2, 2.54],
    ["football", (1.35 + 1.65) / 2, 2],
    ["tableTennis", (0.24 + 0.265) / 2, 0.305],
  ] as const;
  for (const [kind, rebound, drop] of rules) {
    const ball = requireArchetypeFixture(
      AutoMovieArchetypeSphericalBall.create({ kind }, 1),
    );
    const restitution: number | undefined = ball.body.restitution;
    assert.ok(restitution !== undefined, kind);
    assert.ok(Math.abs(restitution - Math.sqrt(rebound / drop)) <= 1e-12, kind);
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
