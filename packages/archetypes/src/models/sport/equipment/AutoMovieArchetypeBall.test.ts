import { archetypeFamilyCompiler as compiler } from "../../../executable/cases/internal/archetypeFamilyCompiler";
import assert from "node:assert/strict";
import { test } from "vitest";

import { BALL_BUILD_REBOUNDS } from "../../../internal/ball-equipment/BALL_BUILD_REBOUNDS";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { AutoMovieArchetypeBall } from "./AutoMovieArchetypeBall";

test("rests every kind on the ground with its top at its diameter", (): void => {
  for (const kind of (Object.keys(AutoMovieArchetypeBall.FORMS) as AutoMovieArchetypeBall.Kind[]).filter((name) => AutoMovieArchetypeBall.FORMS[name].shape === "sphere"))
  {
    const ball = requireArchetypeFixture(compiler.model.compile(AutoMovieArchetypeBall.create({ kind }, 1)));
    const reader = requireArchetypeFixture(compiler.model.prepare(ball, { tables: ["extent"], sites: [] }));
    assert.ok(ball.model.properties && ball.model.properties.mass > 0, kind);
    const height = archetypeExtent(reader, "y");
    assert.ok(Math.abs(height.low) <= 1e-9, kind);
    assert.ok(
      Math.abs(ball.model.affordances.find(({ id }) => id === "top")!.frame.translation.y - height.high) <= 1e-9,
      kind,
    );
    assert.ok(Math.abs(height.size - ball.model.dimensions.diameter!) <= 1e-9, kind);
  }
});

test("leaves the floor at the speed that carries it to its drawn rebound", (): void => {
  // A ball leaving the floor at e times its impact speed rises e^2 of its drop.
  for (const [kind, { drop, rise }] of Object.entries(BALL_BUILD_REBOUNDS) as [AutoMovieArchetypeBall.Kind, NonNullable<(typeof BALL_BUILD_REBOUNDS)[AutoMovieArchetypeBall.Kind]>][])
  {
    const { dimensions, restitution } = requireArchetypeFixture(compiler.model.compile(AutoMovieArchetypeBall.create({ kind }, 1))).model;
    assert.ok(restitution !== null, kind);
    assert.ok(Math.abs(restitution * restitution * drop - dimensions.rebound!) <= 1e-12, kind);
    assert.ok(dimensions.rebound! >= rise.minimum && dimensions.rebound! <= rise.maximum, kind);
  }
});

test("carries an authored restitution and rolling resistance for a staged grounder, and none unread", (): void => {
  const baseball = requireArchetypeFixture(compiler.model.compile(AutoMovieArchetypeBall.create({
      kind: "baseball",
      restitution: 0.4,
      rolling: 0.03,
    }, 1)));
  assert.equal(baseball.model.restitution, 0.4);
  assert.equal(baseball.model.contact?.rolling, 0.03);
  assert.equal(
    requireArchetypeFixture(compiler.model.compile(AutoMovieArchetypeBall.create({ kind: "baseball" }, 1))).model.restitution,
    null,
  );
});

test("takes a stated rebound and leaves it out beside a restitution", (): void => {
  const football = (params: Partial<AutoMovieArchetypeBall.IParams>) =>
    requireArchetypeFixture(compiler.model.compile(AutoMovieArchetypeBall.create({
      kind: "football", ...params,
    }, 1))).model;
  assert.ok(Math.abs(football({ rebound: 1.5 }).restitution! - Math.sqrt(1.5 / 2)) <= 1e-12);
  const own = football({ restitution: 0.5 });
  assert.equal(own.restitution, 0.5);
  assert.equal(own.dimensions.rebound, undefined);
  // A softly pumped training ball comes back lower than the rule's.
  assert.ok(Math.abs(football({ sizes: "specimen", diameter: 0.22, mass: 0.43, rebound: 0.8 }).restitution! - Math.sqrt(0.8 / 2)) <= 1e-12);
});

test("turns by its stated wall, between a thin shell and a solid ball", (): void => {
  const turning = (params: Partial<AutoMovieArchetypeBall.IParams>): number => {
    const { model } = requireArchetypeFixture(compiler.model.compile(AutoMovieArchetypeBall.create({
      kind: "tennis", diameter: 0.067, mass: 0.058, ...params,
    }, 1)));
    return model.properties!.inertia.xx / (model.properties!.mass * 0.0335 * 0.0335);
  };
  assert.ok(Math.abs(turning({}) - 2 / 3) <= 1e-9);
  // A shell's moment is two fifths of the fifth powers' difference over the cubes'.
  const inner: number = 0.0335 - 0.0065;
  const shell: number = (0.4 * (0.0335 ** 5 - inner ** 5)) / (0.0335 ** 3 - inner ** 3) / 0.0335 ** 2;
  assert.ok(Math.abs(turning({ wall: 0.0065 }) - shell) <= 1e-9);
  assert.ok(shell > 0.4 && shell < 2 / 3);
});
