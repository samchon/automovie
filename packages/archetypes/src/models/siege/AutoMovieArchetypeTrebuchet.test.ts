import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import assert from "node:assert/strict";

import { test } from "vitest";

import { requireArchetypeFixture } from "../../internal/seeded-parameters/requireArchetypeFixture";
import { assertArchetypeRefused } from "../../internal/test/archetypes/assertArchetypeRefused";
import { AutoMovieArchetypeTrebuchet } from "./AutoMovieArchetypeTrebuchet";

test("offers the arm, counterweight, pin and winch joints and the pouch and frame sites", (): void => {
  for (const seed of [1, 7]) {
    const engine = requireArchetypeFixture(
      AutoMovieArchetypeTrebuchet.create(undefined, seed),
    );
    const ids: Set<string> = new Set(engine.affordances.map(({ id }) => id));
    for (const id of ["arm", "counterweight", "pin", "winch", "pouch", "frame"])
      assert.ok(ids.has(id), `seed ${seed} lacks ${id}`);
  }
});

test("raises the pouch from the cocked arm to the release, and the counterweight's coupled hinge keeps it plumb", (): void => {
  const engine = requireArchetypeFixture(
    AutoMovieArchetypeTrebuchet.create(undefined, 11),
  );
  const cocked: number = engine.dimensions.cocked!;
  const release: number = engine.dimensions.release!;
  const pouch = (state: Partial<Record<AutoMovieArchetypeTrebuchet.Affordance, number>>): number =>
    requireArchetypeFixture(engine.articulate(state)).affordance("pouch").frame
      .translation.y;
  assert.ok(pouch({ arm: release }) > pouch({ arm: -cocked }));
  for (const arm of [-cocked, release]) {
    const posed = requireArchetypeFixture(engine.articulate({ arm }));
    const weight = posed.parts.find(({ id }) => id === "counterweight")!;
    const up = AutoMovieGeometryQuaternion.rotateVector(weight.transform!.rotation, {
      x: 0,
      y: 1,
      z: 0,
    });
    assert.ok(
      Math.abs(up.x) <= 1e-9 && Math.abs(up.y - 1) <= 1e-9 && Math.abs(up.z) <= 1e-9,
      `arm ${arm}: the counterweight tilts to ${JSON.stringify(up)}`,
    );
  }
});

test("refuses a counterweight beyond its band and an arm turned past its reach", (): void => {
  assertArchetypeRefused(
    AutoMovieArchetypeTrebuchet.create({ counterweight: 999999 }),
    { axis: "counterweight" },
    "counterweight above the band",
  );
  const engine = requireArchetypeFixture(
    AutoMovieArchetypeTrebuchet.create(undefined, 11),
  );
  const reach: number | undefined = engine.affordance("arm").travel;
  assert.ok(reach !== undefined);
  assertArchetypeRefused(
    engine.articulate({ arm: reach + 1 }),
    {},
    "arm past its reach",
  );
});
