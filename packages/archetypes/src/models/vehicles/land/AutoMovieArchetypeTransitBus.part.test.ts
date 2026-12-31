import assert from "node:assert/strict";
import { test } from "vitest";

import type { IPartFixture } from "../../../internal/test/archetypes/IPartFixture";
import { openPartFixture } from "../../../internal/test/archetypes/openPartFixture";
import { readPart } from "../../../internal/test/archetypes/readPart";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypePart } from "../../core/AutoMovieArchetypePart";
import { AutoMovieArchetypeUnits } from "../../core/AutoMovieArchetypeUnits";
import { AutoMovieArchetypeTransitBus } from "./AutoMovieArchetypeTransitBus";

test("stands a low-floor transit bus on its four wheels with doorways, steering and seats", (): void =>
  readPart(AutoMovieArchetypeTransitBus.part({ fareReader: true, standingFittings: { straps: 3 } }), (bus) => {
    const sites = bus.sites();
    for (const id of [
      "aisle",
      "driverSeat",
      "seat",
      "frontDoorway",
      "frontThreshold",
      "frontGrabRail",
      "rearDoorway",
      "rearThreshold",
      "rearGrabRail",
      "leftSteeringGrip",
      "rightSteeringGrip",
      "acceleratorPad",
      "brakePad",
      "overheadRail",
      "strapGrip1",
      "strapGrip3",
      "stopButtonFace",
      "fareReader",
    ])
      assert.ok(sites.includes(id), `missing site ${id}`);
    // Published New Flyer Xcelsior curb weight (27,750 lb) and 20:1 steering ratio.
    assert.ok(Math.abs(bus.weigh().mass - 27_750 * AutoMovieArchetypeUnits.POUND) <= 1e-3);
    assert.ok(Math.abs(bus.port("aisle").at[1] - AutoMovieArchetypeTransitBus.FLOOR) <= 1e-6);
    // Sliding frontDoor moves its follower leaf by the same travel.
    assert.ok(Math.abs(bus.follows("frontDoorFollower", "frontDoor", 0.4) - 0.4) <= 1e-6);
    // Turning the steering wheel turns both front road wheels by 1/ratio.
    assert.ok(Math.abs(bus.follows("frontLeftWheel", "wheel", 200) - 10) <= 1e-6);
    assert.ok(Math.abs(bus.follows("frontRightWheel", "wheel", 200) - 10) <= 1e-6);
    bus.port("base", { frontLeftSpin: 180, rearRightSpin: 90, accelerator: 10, brake: 15 });
    bus.refuses({ frontDoor: -0.01 }, { accelerator: 25 });
  }));

test("preserves physical mass, extent and contacts across low and high detail on a transit bus", (): void => {
  const part = AutoMovieArchetypeTransitBus.part({
    drawings: {
      "body-deck": { type: "bevel", width: 2.5, height: 0.16, depth: 12, inset: 0.01 },
    },
  });
  const read = (detail: "low" | "high") => {
    let result: unknown;
    readPart(AutoMovieArchetypePart.use(part, { detail }), (bus) => {
      result = [bus.weigh(), bus.port("aisle"), bus.port("driverSeat"), bus.sites()];
    });
    return result;
  };
  assert.deepEqual(read("high"), read("low"));
});

test("mounts dual headlamp spot lights and lamp lens outputs on a transit bus", (): void => {
  const fixture: IPartFixture = openPartFixture({ bus: AutoMovieArchetypeTransitBus.part() });
  try {
    const scene = requireArchetypeFixture(
      fixture.compiler.model.product(
        { type: "reference", target: "part-model", id: "bus" },
        { type: "scene" },
      ),
    );
    assert.equal(scene.lights?.length, 2);
    assert.equal(
      scene.outputs?.filter(({ to }) => to.type === "light" && to.property === "emission").length,
      2,
    );
    assert.ok(
      (scene.outputs?.filter(({ to }) => to.type === "material" && to.property === "emission")
        .length ?? 0) >= 10,
    );
  } finally {
    fixture.close();
  }
});
