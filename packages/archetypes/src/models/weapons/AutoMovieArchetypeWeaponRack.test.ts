import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IAutoMovieVector3 } from "@automovie/interface";

import { requireArchetypeFixture } from "../../internal/seeded-parameters/requireArchetypeFixture";
import { archetypeExtent } from "../../internal/test/archetypes/archetypeExtent";
import { AutoMovieArchetypeWeaponRack } from "./AutoMovieArchetypeWeaponRack";

type Rack = Extract<ReturnType<typeof AutoMovieArchetypeWeaponRack.create>, { success: true }>["value"];

function near(got: number, wanted: number, label: string): void {
  assert.ok(Math.abs(got - wanted) <= 1e-12, `${label}: ${got}, ${wanted} expected`);
}

function out(rack: Rack, site: AutoMovieArchetypeWeaponRack.Affordance): IAutoMovieVector3 {
  return AutoMovieGeometryQuaternion.rotateVector(rack.affordance(site).frame.rotation, { x: 0, y: 1, z: 0 });
}

describe("AutoMovieArchetypeWeaponRack", (): void => {
  test("builds each read stand whole to its maker's width, depth and height on the floor", (): void => {
    for (const [model, width, depth, height] of [
      // Medieval Extreme: a 66 x 23 cm base, 84 cm high.
      ["medievalExtreme", 0.66, 0.23, 0.84],
      // Gladney: 69.5 x 22 x 66 cm.
      ["gladney", 0.695, 0.22, 0.66],
    ] as const) {
      const rack: Rack = requireArchetypeFixture(AutoMovieArchetypeWeaponRack.create({ model }, 2));
      near(archetypeExtent(rack, "x").size, width, `${model} width`);
      near(archetypeExtent(rack, "z").size, depth, `${model} depth`);
      near(archetypeExtent(rack, "y").low, 0, `${model} on the floor`);
      near(archetypeExtent(rack, "y").high, height, `${model} height`);
      near(rack.body.mass, rack.dimensions.mass!, `${model} mass`);
    }
  });

  test("spaces six slots evenly between the posts, each under a notch in the rail's front", (): void => {
    for (const model of ["medievalExtreme", "gladney"] as const) {
      const rack: Rack = requireArchetypeFixture(AutoMovieArchetypeWeaponRack.create({ model }, 4));
      const left: number = archetypeExtent(rack, "x", ["leftPost"]).high;
      const pitch: number = (archetypeExtent(rack, "x", ["rightPost"]).low - left) / 6;
      const base = { y: archetypeExtent(rack, "y", ["base"]), z: archetypeExtent(rack, "z", ["base"]) };
      const rail = { y: archetypeExtent(rack, "y", ["rail"]), z: archetypeExtent(rack, "z", ["rail"]) };
      for (const k of [1, 2, 3, 4, 5, 6] as const) {
        const x: number = left + (k - 0.5) * pitch;
        const slot = rack.affordance(`slot${k}`);
        assert.equal(slot.kind, "surface");
        near(slot.frame.translation.x, x, `${model} slot${k} x`);
        near(slot.frame.translation.y, base.y.high, `${model} slot${k} on the base's top`);
        near(slot.frame.translation.z, (base.z.low + base.z.high) / 2, `${model} slot${k} z`);
        near(out(rack, `slot${k}`).y, 1, `${model} slot${k} faces up`);
        const notch = rack.affordance(`rail${k}`);
        near(notch.frame.translation.x, x, `${model} rail${k} over its slot`);
        near(notch.frame.translation.y, (rail.y.low + rail.y.high) / 2, `${model} rail${k} y`);
        near(notch.frame.translation.z, rail.z.high, `${model} rail${k} on the rail's front`);
        near(out(rack, `rail${k}`).z, 1, `${model} rail${k} faces forward`);
      }
    }
  });
});
