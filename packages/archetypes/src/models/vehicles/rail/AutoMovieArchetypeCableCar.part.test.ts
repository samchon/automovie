import assert from "node:assert/strict";
import { test } from "vitest";

import { readPart } from "../../../internal/test/archetypes/readPart";
import { refusePart } from "../../../internal/test/archetypes/refusePart";
import { AutoMovieArchetypeCableCar } from "./AutoMovieArchetypeCableCar";

test("hangs the cabin of a cable car under its cable", (): void =>
  readPart(AutoMovieArchetypeCableCar.part(), (car) => {
    // The leaves slide outside a wall 1 m from the middle, and the grip is 0.168 m high.
    car.spans([-1, -4.4, -1.2], [1.05, 0.084, 1.2]);
    assert.ok(Math.abs(car.weigh().mass - 650) <= 1e-6);
    assert.deepEqual(car.sites(), ["frontSeat", "inside", "rearSeat"]);
    car.stands("inside", [0, -4.35, 0], [0, 1, 0]);
    car.stands("frontSeat", [0, -3.9, 0.73], [0, 1, 0]);
    car.stands("rearSeat", [0, -3.9, -0.73], [0, 1, 0]);
  }));

test("swings the cabin of a cable car along the cable", (): void =>
  readPart(AutoMovieArchetypeCableCar.part(), (car) => {
    for (const hanger of [-45, 45]) {
      const sine = Math.sign(hanger) * Math.SQRT1_2;
      car.shifts("frontSeat", { hanger }, [
        0,
        -3.9 * (Math.SQRT1_2 - 1) - 0.73 * sine,
        -3.9 * sine + 0.73 * (Math.SQRT1_2 - 1),
      ]);
    }
    car.shifts("base", { hanger: 45 }, [0, 0, 0]);
    car.refuses({ hanger: 45.1 }, { hanger: -45.1 });
  }));

test("parts the leaves of a cable car's door by one control", (): void =>
  readPart(AutoMovieArchetypeCableCar.part({ doorWidth: 1 }), (car) => {
    car.stands("frontDoorMark", [1.05, -3.3, 0]);
    car.shifts("frontDoorMark", { frontDoor: 0.5 }, [0, 0, 0.5]);
    car.shifts("rearDoorMark", { frontDoor: 0.5 }, [0, 0, -0.5]);
    assert.ok(Math.abs(car.follows("rearDoor", "frontDoor", 0.2) - 0.2) <= 1e-9);
    car.refuses({ frontDoor: 0.501 }, { frontDoor: -0.001 });
  }));

test("refuses a cable car whose walls reach its roof", (): void =>
  refusePart(AutoMovieArchetypeCableCar.part({ sill: 2.2 }), /positive/));
