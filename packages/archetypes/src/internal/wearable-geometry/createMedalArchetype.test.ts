import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { AutoMovieCorePhysics } from "@automovie/core";
import type { IAutoMovieAffordance, IAutoMoviePhysicalShape, IAutoMovieRigidTransform } from "@automovie/interface";

import { archetypeExtent } from "../test/archetypes/archetypeExtent";
import { createMedalArchetype } from "./createMedalArchetype";
import { requireArchetypeFixture } from "../seeded-parameters/requireArchetypeFixture";

describe("createMedalArchetype", (): void => {
  test("pinches the ribbon through its thickness 2 cm above its end, clear of the disc, for any ribbon and disc", (): void => {
    const identity: IAutoMovieRigidTransform = { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };
    const cases: [ribbon: number | undefined, diameter: number | undefined, seed: number | undefined][] = [
      [undefined, undefined, undefined],
      [undefined, undefined, 31],
    ];
    for (const ribbon of [0.4, 0.5]) for (const diameter of [0.07, 0.085]) cases.push([ribbon, diameter, undefined]);
    for (const [ribbon, diameter, seed] of cases) {
      const medal = requireArchetypeFixture(createMedalArchetype(ribbon === undefined || diameter === undefined ? {} : { ribbon, diameter }, seed));
      const label: string = `${ribbon} ${diameter} ${seed}`;
      const shapes: IAutoMoviePhysicalShape[] = medal.shapes();
      const hold: IAutoMovieAffordance = medal.affordance("hold");
      const thickness: number = archetypeExtent(shapes, "z", ["ribbon"]).size;
      const at = hold.frame.translation;
      const distance = (id: string): number =>
        AutoMovieCorePhysics.preparePhysicalShapeSegmentDistance(shapes.find((shape) => shape.id === id)!)(identity)(at, at);
      assert.ok(nclose(hold.aperture!, thickness, 1e-9), `${label} aperture`);
      assert.ok(nclose(at.y - archetypeExtent(shapes, "y", ["ribbon"]).low, 0.02, 1e-9), `${label} above the end`);
      assert.ok(nclose(distance("ribbon"), -thickness / 2, 1e-9), `${label} mid-thickness`);
      assert.ok(nclose(distance("disc"), 0.02, 1e-9), `${label} clears the disc`);
      assert.ok(nclose(medal.affordance("wear").frame.translation.z, archetypeExtent(shapes, "z", ["disc"]).low, 1e-9), `${label} wear on the disc's back`);
    }
  });
});
