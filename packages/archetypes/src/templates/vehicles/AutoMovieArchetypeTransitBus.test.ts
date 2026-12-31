import assert from "node:assert/strict";
import { test } from "vitest";

import { readPart } from "../../internal/test/archetypes/readPart";
import { AutoMovieArchetypeUnits } from "../../primitives/physics/AutoMovieArchetypeUnits";
import { AutoMovieArchetypeTransitBus } from "./AutoMovieArchetypeTransitBus";

test("transit bus stands on four wheels with doorways, steering and optional fittings", () => {
  readPart(
    AutoMovieArchetypeTransitBus.part({ fareReader: true, standingFittings: { straps: 3 } }),
    (bus) => {
      const sites = bus.sites();
      for (const id of [
        "aisle",
        "driverSeat",
        "seat",
        "frontDoorway",
        "rearDoorway",
        "leftSteeringGrip",
        "rightSteeringGrip",
        "acceleratorPad",
        "brakePad",
        "overheadRail",
        "strapGrip3",
        "stopButtonFace",
        "fareReader",
      ])
        assert.ok(sites.includes(id), `missing site ${id}`);
      assert.ok(Math.abs(bus.weigh().mass - 27_750 * AutoMovieArchetypeUnits.POUND) <= 1e-3);
      assert.ok(Math.abs(bus.port("aisle").at[1] - AutoMovieArchetypeTransitBus.FLOOR) <= 1e-6);
      assert.ok(Math.abs(bus.follows("frontDoorFollower", "frontDoor", 0.4) - 0.4) <= 1e-6);
      assert.ok(Math.abs(bus.follows("frontLeftWheel", "wheel", 200) - 10) <= 1e-6);
      assert.ok(Math.abs(bus.follows("frontRightWheel", "wheel", 200) - 10) <= 1e-6);
      bus.refuses({ frontDoor: -0.01 }, { accelerator: 25 });
    },
  );
});
