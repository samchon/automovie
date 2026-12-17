import assert from "node:assert/strict";
import { nclose } from "@automovie/config";
import { test } from "vitest";

import { requireArchetypeFixture } from "../seeded-parameters/requireArchetypeFixture";
import { createLongGunArchetype } from "./createLongGunArchetype";

test("takes the Kar 98k's printed length and barrel whole", (): void => {
  const gun = requireArchetypeFixture(
    createLongGunArchetype({ kind: "rifle", model: "kar98k" }, 3),
  );
  const muzzle = gun.affordance("muzzle").frame.translation;
  const sight = gun.affordance("sight").frame.translation;
  assert.ok(nclose(muzzle.z, 43.5 * 0.0254, 1e-9));
  assert.ok(nclose(muzzle.z - sight.z, 23.4 * 0.0254, 1e-9));
});

test("draws a musket's ramrod out of its front pipe", (): void => {
  const gun = requireArchetypeFixture(
    createLongGunArchetype({ kind: "musket" }, 5),
  );
  const slide = gun.affordance("ramrod");
  const drawn = requireArchetypeFixture(
    gun.articulate({ ramrod: slide.travel! }),
  );
  const tail: number =
    drawn.affordance("ramrod").frame.translation.z - gun.dimensions.barrel!;
  assert.ok(nclose(tail, gun.affordance("pipe").frame.translation.z, 1e-9));
});

test("carries a carbine's butt and a shotgun's fore-end on their slides", (): void => {
  for (const [kind, slide, carried] of [
    ["carbine", "stock", "butt"],
    ["shotgun", "pump", "foreEnd"],
  ] as const) {
    const gun = requireArchetypeFixture(createLongGunArchetype({ kind }, 2));
    const travel: number = gun.affordance(slide).travel!;
    const moved = requireArchetypeFixture(gun.articulate({ [slide]: travel }));
    assert.ok(
      nclose(
        moved.affordance(carried).frame.translation.z,
        gun.affordance(carried).frame.translation.z - travel,
        1e-9,
      ),
      kind,
    );
  }
});
