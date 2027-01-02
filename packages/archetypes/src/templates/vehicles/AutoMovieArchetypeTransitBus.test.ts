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
      const track = BUILD.width - 2 * BUILD.tyre.inset - BUILD.tyre.width;
      const halfTrack = track / 2;
      const steer = (input: number, side: 1 | -1): number => {
        const middle = input / TRANSIT_BUS_CAB.ratio;
        if (middle === 0) return 0;
        const radius = BUILD.axle.wheelbase / Math.tan(middle * Math.PI / 180);
        return Math.atan(BUILD.axle.wheelbase / (radius - side * halfTrack)) * 180 / Math.PI;
      };
      const steered = (actual: number, expected: number, label: string): void =>
        assert.ok(Math.abs(actual - expected) <= 1e-6, `${label}: ${actual} instead of ${expected}`);
      for (const input of [200, -200]) {
        steered(bus.follows("frontLeftWheel", "wheel", input), steer(input, 1), `left wheel at ${input}`);
        steered(bus.follows("frontRightWheel", "wheel", input), steer(input, -1), `right wheel at ${input}`);
      }
      assert.ok(steer(200, 1) > 0 && steer(200, -1) > 0 && steer(200, 1) > steer(200, -1), "positive Ackermann inequality");
      assert.ok(steer(-200, 1) < 0 && steer(-200, -1) < 0 && steer(-200, 1) > steer(-200, -1), "negative Ackermann inequality");
      assertNear(bus.follows("frontLeftWheel", "wheel", 0), 0, "straight left wheel");
      assertNear(bus.follows("frontRightWheel", "wheel", 0), 0, "straight right wheel");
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
