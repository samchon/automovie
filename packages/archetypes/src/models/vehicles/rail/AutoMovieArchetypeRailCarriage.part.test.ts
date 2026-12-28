import assert from "node:assert/strict";
import { test } from "vitest";

import { readPart } from "../../../internal/test/archetypes/readPart";
import { refusePart } from "../../../internal/test/archetypes/refusePart";
import { AutoMovieArchetypeRailCarriage as RailCarriage } from "./AutoMovieArchetypeRailCarriage";

const { BUILD } = RailCarriage;
const RADIAN = Math.PI / 180;

test("stands a rail car on the rail at its published size", (): void =>
  readPart(RailCarriage.part(), (car) => {
    // 126 inches wide, 130 inches high and 75 feet long over the couplers.
    car.spans([-1.6002, 0, -11.43], [1.6002, 3.302, 11.43]);
    assert.ok(Math.abs(car.weigh().mass - 65_000 * 0.45359237) <= 1e-6);
    assert.deepEqual(car.sites(), ["aisle", "doorway", "grabRail", "seat", "threshold"]);
    car.stands("aisle", [0, 1.016, 0], [0, 1, 0]);
    car.stands("threshold", [1.4202, 1.016, 0], [0, 1, 0]);
    car.stands("doorway", [1.6002, 1.016, 0], [0, 1, 0]);
    car.stands("grabRail", [1.1302, 2.1082, 0.8458], [-1, 0, 0]);
  }));

test("opens both leaves of a rail car's doorway and no other", (): void =>
  readPart(RailCarriage.part(), (car) => {
    // A leaf is 27 inches wide.
    for (const door of ["rearDoor", "door", "frontDoor", "farDoor0", "farDoor1", "farDoor2"])
      for (const open of [0.3, 0.6858]) {
        car.shifts(`${door}Mark`, { [door]: open }, [0, 0, open]);
        car.shifts(`${door}FollowerMark`, { [door]: open }, [0, 0, -open]);
      }
    car.stands("doorMark", [1.5252, 2.031, 0]);
    car.shifts("frontDoorMark", { door: 0.6858 }, [0, 0, 0]);
    car.refuses({ door: 0.686 }, { door: -0.001 });
  }));

test("turns a rail car's truck with the wheelsets that roll under it", (): void =>
  readPart(RailCarriage.part(), (car) => {
    // The axle stands 45 inches before the truck's middle, on wheels of 15 inches.
    const [x, z] = [0.5 * 1.4351, 1.143 + 0.381];
    car.stands("frontTruckFrontAxleMark", [x, 0.381, 7.9248 + z]);
    for (const turn of [-6, 6]) {
      const [sine, cosine] = [Math.sin(turn * RADIAN), Math.cos(turn * RADIAN)];
      car.shifts("frontTruckFrontAxleMark", { frontTruck: turn }, [
        x * (cosine - 1) + z * sine,
        0,
        z * (cosine - 1) - x * sine,
      ]);
    }
    // A quarter turn ahead brings the foremost point to the rail.
    for (const axle of ["rearTruckRearAxle", "rearTruckFrontAxle", "frontTruckRearAxle"])
      car.shifts(`${axle}Mark`, { [axle]: 90 }, [0, -0.381, -0.381]);
    car.shifts("rearTruckRearAxleMark", { frontTruck: 6 }, [0, 0, 0]);
    car.refuses({ frontTruck: 6.1 }, { rearTruck: -6.1 });
  }));

test("sets a rail car's seat anywhere in its band", (): void => {
  for (const seatHeight of [0.4318, 0.4572, 0.4826])
    readPart(RailCarriage.part({ seatHeight }), (car) =>
      car.stands("seat", [-0.722, 1.016 + seatHeight, 1.9016], [0, 1, 0]),
    );
});

test("gives standing passengers of a rail car straps and a stop button", (): void =>
  readPart(RailCarriage.part({ standingFittings: { straps: 4 } }), (car) => {
    car.stands("overheadRail", [0.4426, 2.916, 0], [0, -1, 0]);
    // Four straps share nine metres, each half a step from the ends.
    [-3.375, -1.125, 1.125, 3.375].forEach((z, index) =>
      car.stands(`strapGrip${index + 1}`, [0.4426, 2.666, z], [0, 1, 0]),
    );
    car.shifts("strapGrip1", { strapPendulum1: 30 }, [0.125, 0.25 * (1 - Math.sqrt(0.75)), 0]);
    car.shifts("strapGrip2", { strapPendulum1: 30 }, [0, 0, 0]);
    // The cap stands 37 mm out of the pole's face toward the aisle.
    car.stands("stopButtonFace", [1.1302 - 0.0174625 - 0.037, 1.9582, 0.8458], [-1, 0, 0]);
    car.shifts("stopButtonFace", { stopButton: 0.004 }, [0.004, 0, 0]);
    car.refuses({ stopButton: 0.0041 }, { strapPendulum1: 30.1 });
  }));

test("builds a rail car on three trucks of three axles with doors in one side", (): void =>
  readPart(
    RailCarriage.part({
      build: {
        doorways: { platform: [{ id: "door", station: 0 }], far: [] },
        rows: [{ station: 2, count: 2, side: "platform" }],
        trucks: (["rearTruck", "truck1", "frontTruck"] as const).map((id, index) => ({
          id,
          station: 7 * (index - 1),
          axles: [-1, 0, 1],
        })),
      },
    }),
    (car) => {
      assert.deepEqual(car.sites(), ["aisle", "doorway", "grabRail", "threshold"]);
      car.stands("truck1MiddleAxle1Mark", [0.5 * 1.4351, 0.381, 0.381]);
      car.shifts("truck1MiddleAxle1Mark", { truck1MiddleAxle1: 180 }, [0, 0, -0.762]);
      car.shifts("doorMark", { door: 0.6858 }, [0, 0, 0.6858]);
    },
  ));

test("refuses a rail car whose windows begin over its doors", (): void =>
  refusePart(
    RailCarriage.part({ build: { window: { ...BUILD.window, sill: 2.1 } } }),
    /positive/,
  ));
