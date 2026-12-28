import assert from "node:assert/strict";
import { test } from "vitest";

import { BALL_BUILD_REBOUNDS } from "../../../internal/ball-equipment/BALL_BUILD_REBOUNDS";
import { openPartFixture } from "../../../internal/test/archetypes/openPartFixture";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypeBall } from "./AutoMovieArchetypeBall";

test("rests every spherical kind on the ground with its top at its diameter", (): void => {
  const kinds = (Object.keys(AutoMovieArchetypeBall.FORMS) as AutoMovieArchetypeBall.Kind[]).filter(
    (name) => AutoMovieArchetypeBall.FORMS[name].shape === "sphere",
  );
  const parts = Object.fromEntries(kinds.map((kind) => [kind, AutoMovieArchetypeBall.part({ kind })]));
  const fixture = openPartFixture(parts);
  try {
    for (const kind of kinds) {
      assert.ok(fixture.weigh(kind).mass > 0, kind);
      const extent = fixture.extent(kind);
      assert.ok(Math.abs(extent.min.y) <= 1e-9, kind);
      assert.ok(Math.abs(fixture.port(kind, "top").at[1] - extent.max.y) <= 1e-9, kind);
      assert.ok(Math.abs(extent.max.y - extent.min.y - (extent.max.x - extent.min.x)) <= 1e-9, kind);
    }
  } finally {
    fixture.close();
  }
});

test("leaves the floor at the speed that carries it to its published rebound", (): void => {
  const entries = Object.entries(BALL_BUILD_REBOUNDS) as [
    AutoMovieArchetypeBall.Kind,
    NonNullable<(typeof BALL_BUILD_REBOUNDS)[AutoMovieArchetypeBall.Kind]>,
  ][];
  const fixture = openPartFixture(
    Object.fromEntries(entries.map(([kind]) => [kind, AutoMovieArchetypeBall.part({ kind })])),
  );
  try {
    // A ball leaving the floor at e times its impact speed rises e^2 of its drop.
    for (const [kind, { drop, rise }] of entries) {
      const restitution = requireArchetypeFixture(
        fixture.compiler.model.product(
          { type: "reference", target: "part-model", id: kind },
          { type: "restitution" },
        ),
      );
      assert.ok(typeof restitution === "number", kind);
      const rebound = restitution * restitution * drop;
      assert.ok(rebound >= rise.minimum - 1e-12 && rebound <= rise.maximum + 1e-12, kind);
    }
  } finally {
    fixture.close();
  }
});

test("carries an authored restitution and rolling resistance for a staged grounder, and none unread", (): void => {
  const authored = AutoMovieArchetypeBall.part({
    kind: "baseball",
    restitution: 0.4,
    rolling: 0.03,
  });
  assert.equal(authored.rig?.materials?.[0]?.restitution, 0.4);
  assert.equal(authored.rig?.materials?.[0]?.rolling, 0.03);
  const plain = AutoMovieArchetypeBall.part({ kind: "baseball" });
  assert.equal(plain.rig?.materials?.[0]?.restitution, undefined);
});

test("turns by its stated wall, between a thin shell and a solid ball", (): void => {
  const fixture = openPartFixture({
    thin: AutoMovieArchetypeBall.part({ kind: "tennis", diameter: 0.067, massKg: 0.058 }),
    walled: AutoMovieArchetypeBall.part({ kind: "tennis", diameter: 0.067, massKg: 0.058, wall: 0.0065 }),
  });
  try {
    const turning = (id: string): number => {
      const props = requireArchetypeFixture(
        fixture.compiler.model.product(
          { type: "reference", target: "part-model", id },
          { type: "properties" },
        ),
      );
      assert.ok(props !== null);
      return props.inertia.xx / (props.mass * 0.0335 * 0.0335);
    };
    assert.ok(Math.abs(turning("thin") - 2 / 3) <= 1e-9);
    // A shell's moment is two fifths of the fifth powers' difference over the cubes'.
    const inner: number = 0.0335 - 0.0065;
    const shell: number =
      (0.4 * (0.0335 ** 5 - inner ** 5)) / (0.0335 ** 3 - inner ** 3) / 0.0335 ** 2;
    assert.ok(Math.abs(turning("walled") - shell) <= 1e-9);
    assert.ok(shell > 0.4 && shell < 2 / 3);
  } finally {
    fixture.close();
  }
});
