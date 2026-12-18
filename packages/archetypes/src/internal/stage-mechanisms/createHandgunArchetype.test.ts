import assert from "node:assert/strict";
import { nclose } from "@automovie/config";
import { test } from "vitest";

import { requireArchetypeFixture } from "../seeded-parameters/requireArchetypeFixture";
import { createHandgunArchetype } from "./createHandgunArchetype";

test("weighs a full G17 its magazine's 237 g more than an empty one", (): void => {
  const empty = requireArchetypeFixture(
    createHandgunArchetype({ frame: "fullSize", model: "g17" }),
  );
  const loaded = requireArchetypeFixture(
    createHandgunArchetype({ frame: "fullSize", model: "g17", loaded: true }),
  );
  assert.ok(nclose(empty.body.mass, 0.708, 1e-9));
  assert.ok(nclose(loaded.body.mass, 0.945, 1e-9));
});

test("draws a pistol's slide and sights back and leaves its muzzle", (): void => {
  const gun = requireArchetypeFixture(
    createHandgunArchetype({ frame: "compact" }, 4),
  );
  const travel: number = gun.affordance("slide").travel!;
  const racked = requireArchetypeFixture(gun.articulate({ slide: travel }));
  for (const id of ["sight", "frontSight"] as const)
    assert.ok(
      nclose(
        racked.affordance(id).frame.translation.z,
        gun.affordance(id).frame.translation.z - travel,
        1e-9,
      ),
      id,
    );
  assert.deepEqual(
    racked.affordance("muzzle").frame.translation,
    gun.affordance("muzzle").frame.translation,
  );
});

test("brings the next chamber to the place of the last as the hammer reaches full cock", (): void => {
  const gun = requireArchetypeFixture(
    createHandgunArchetype({ frame: "revolver" }, 2),
  );
  const cocked = requireArchetypeFixture(
    gun.articulate({ hammer: gun.affordance("hammer").travel! }),
  );
  const rest = Array.from(
    { length: 6 },
    (_, k) =>
      gun.affordance(`chamber${k + 1}` as "chamber1").frame.translation,
  );
  const turned = cocked.affordance("chamber1").frame.translation;
  const taken = rest.findIndex(
    (place) =>
      nclose(place.x, turned.x, 1e-9) &&
      nclose(place.y, turned.y, 1e-9) &&
      nclose(place.z, turned.z, 1e-9),
  );
  assert.ok(taken === 1 || taken === 5, `chamber ${taken + 1}`);
});
