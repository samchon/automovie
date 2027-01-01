import assert from "node:assert/strict";
import { test } from "vitest";

import { assertNear } from "../../internal/test/archetypes/assertNear";
import { readPart } from "../../internal/test/archetypes/readPart";
import { readObjects } from "../../internal/test/parts/readObjects";
import { AutoMovieArchetypeUnits } from "../../primitives/physics/AutoMovieArchetypeUnits";
import { TRANSIT_BUS } from "../../internal/templates/transport/road-vehicle-geometry/TRANSIT_BUS";
import { TRANSIT_BUS_CAB } from "../../internal/templates/transport/road-vehicle-geometry/TRANSIT_BUS_CAB";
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
      const BUILD = TRANSIT_BUS;
      const wheelX = BUILD.width / 2 - BUILD.tyre.inset - BUILD.tyre.width / 2;
      const middle = 200 / TRANSIT_BUS_CAB.ratio;
      const tangent = Math.tan(middle * Math.PI / 180);
      const steer = (offset: number): number =>
        Math.atan(tangent / (1 - (offset / BUILD.axle.wheelbase) * tangent)) * 180 / Math.PI;
      // steerWheel.ts bounds axle-line error by 1 mm on a 10 m radius, i.e. atan(0.001/10) = 0.00573 degrees.
      const physicalBound = Math.atan(0.001 / 10) * 180 / Math.PI;
      const steered = (actual: number, expected: number, label: string): void =>
        assert.ok(Math.abs(actual - expected) <= physicalBound, `${label}: ${actual} instead of ${expected} within physical bound ${physicalBound}`);
      steered(bus.follows("frontLeftWheel", "wheel", 200), steer(wheelX), "left wheel steers inward more");
      steered(bus.follows("frontRightWheel", "wheel", 200), steer(-wheelX), "right wheel steers outward less");
      assertNear(bus.follows("frontLeftWheel", "wheel", 0), 0, "straight left wheel");
      assertNear(bus.follows("frontRightWheel", "wheel", 0), 0, "straight right wheel");
      assert.ok(bus.follows("frontLeftWheel", "wheel", -200) < 0, "reverse turn steers left negative");
      assert.ok(bus.follows("frontRightWheel", "wheel", -200) < 0, "reverse turn steers right negative");
      bus.refuses({ frontDoor: -0.01 }, { accelerator: 25 });
    },
  );
});

test("transit bus standing fittings hang three straps evenly and slide the stop button inward", () => {
  const BUILD = TRANSIT_BUS;
  const part = AutoMovieArchetypeTransitBus.part({ aisleWidth: 0.59, standingFittings: { straps: 3 } });
  readObjects({ bus: part }, ({ site }) => {
    const rail = site("bus", "overheadRail").at;
    assertNear(rail[1], BUILD.floor + BUILD.overhead.height, "rail height");
    const start = BUILD.overhead.start;
    const step = (BUILD.overhead.end - BUILD.overhead.start) / 3;
    for (let n = 1; n <= 3; n++) {
      const grip = site("bus", `strapGrip${n}`).at;
      assertNear(grip[0], BUILD.overhead.across, `strap ${n} x`);
      assertNear(grip[1], BUILD.floor + BUILD.overhead.height - 0.25, `strap ${n} y`);
      assertNear(grip[2], start + (n - 0.5) * step, `strap ${n} z`);
    }
    const rest = site("bus", "strapGrip1").at;
    const swung = site("bus", "strapGrip1", { strapPendulum1: 30 }).at;
    assertNear(swung[0] - rest[0], 0.25 * Math.sin(Math.PI / 6), "strap swings");
    const face = site("bus", "stopButtonFace").at;
    const pressed = site("bus", "stopButtonFace", { stopButton: 0.004 }).at;
    assertNear(pressed[0] - face[0], -0.004, "stop button moves inward -X");
  });
});
