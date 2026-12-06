import type { IAutoMovieAffordance, IAutoMovieModelPart, IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { AutoMovieArchetypeCar } from "../../vehicles/AutoMovieArchetypeCar";
import { CAR_RECIPE_UNITS } from "./CAR_RECIPE_UNITS";
import { controlsCarCabin } from "./controlsCarCabin";
import type { ICarBodyLayout } from "./ICarBodyLayout";
import { layoutCarBody } from "./layoutCarBody";

type Cabin = ReturnType<AutoMovieArchetypeBuilder<AutoMovieArchetypeCar.Affordance, AutoMovieArchetypeCar.Dimension>["build"]>;

function controls(side: number): { car: Cabin; layout: ICarBodyLayout } {
  const builder = new AutoMovieArchetypeBuilder<AutoMovieArchetypeCar.Affordance, AutoMovieArchetypeCar.Dimension>({
    id: "car",
    name: "car",
    material: "steel",
    draw: new AutoMovieArchetypeDrawSession<AutoMovieArchetypeCar.Dimension>("car", CAR_RECIPE_UNITS, undefined),
  });
  const layout: ICarBodyLayout = layoutCarBody("sedan", side, {
    wheelbase: 2.8,
    length: 4.8,
    width: 1.8,
    height: 1.45,
    seatHeight: 0.27,
    steeringAngle: 30,
    steeringDiameter: 0.38,
    lockTurns: 2.5,
    pedalTravel: 0.05,
  });
  controlsCarCabin(builder, layout);
  return { car: builder.build(1000), layout };
}

function near(actual: number | undefined, expected: number): void {
  assert.ok(actual !== undefined, `${expected} is stated`);
  assert.ok(Math.abs(actual - expected) < 1e-9, `${actual} is not ${expected}`);
}

function nearVector(actual: IAutoMovieVector3, x: number, y: number, z: number): void {
  near(actual.x, x);
  near(actual.y, y);
  near(actual.z, z);
}

describe("controlsCarCabin", (): void => {
  const { car, layout } = controls(1);

  test("centres the steering wheel at the layout's hub with its drawn radius and half the lock-to-lock turn", (): void => {
    const wheel: IAutoMovieAffordance = car.affordance("wheel");
    assert.equal(wheel.kind, "wheel");
    nearVector(wheel.frame.translation, layout.wheel.x, layout.wheel.y, layout.wheel.z);
    near(wheel.radius, 0.19);
    near(wheel.travel, 450);
    assert.deepEqual(wheel.parts, ["steering-rim", "steering-spoke"]);
    for (const id of ["steering-rim", "steering-column", "steering-spoke"])
      assert.ok(car.parts.some((part: IAutoMovieModelPart): boolean => part.id === id), id);
  });

  test("puts the right hand's grip on the rim's right side, turning with the wheel", (): void => {
    const grip: IAutoMovieAffordance = car.affordance("rightSteeringGrip");
    assert.equal(grip.kind, "handle");
    assert.equal(grip.symmetry, "round");
    nearVector(grip.frame.translation, layout.wheel.x - 0.19, layout.wheel.y, layout.wheel.z);
    assert.equal(grip.rides, "wheel");
  });

  test("rests the free feet on the floor 0.127 m either side of each seat's centreline at the heel's station", (): void => {
    // A left-hand drive: the driver 0.381 m to +X, the car's left.
    for (const [id, x] of [
      ["driverLeftRest", 0.508],
      ["passengerLeftRest", -0.254],
      ["passengerRightRest", -0.508],
    ] satisfies [AutoMovieArchetypeCar.Affordance, number][]) {
      const rest: IAutoMovieAffordance = car.affordance(id);
      assert.equal(rest.kind, "surface");
      nearVector(rest.frame.translation, x, 0.3, layout.heel.z);
    }
  });

  test("lays the accelerator under the driver's right foot at the ball, its plate facing out of the pedal plane", (): void => {
    const pedal: IAutoMovieAffordance = car.affordance("accelerator");
    assert.equal(pedal.kind, "pedal");
    near(pedal.travel, 0.05);
    near(pedal.width, 0.05);
    near(pedal.depth, 0.08);
    assert.deepEqual(pedal.parts, ["pedal-accelerator"]);
    const at: IAutoMovieVector3 = pedal.frame.translation;
    near(at.x, 0.254);
    // 5 mm off the plate, perpendicular to the heel-to-ball line, toward the seat.
    const off: IAutoMovieVector3 = { x: 0, y: at.y - layout.ball.y, z: at.z - layout.ball.z };
    near(Math.hypot(off.y, off.z), 0.005);
    const run: IAutoMovieVector3 = { x: 0, y: layout.ball.y - layout.heel.y, z: layout.ball.z - layout.heel.z };
    near(off.y * run.y + off.z * run.z, 0);
    assert.ok(off.z < 0 && off.y > 0, "the plate faces up and back toward the seat");
  });

  test("seats a right-hand driver's feet and grip on the other side", (): void => {
    const right = controls(-1);
    nearVector(right.car.affordance("driverLeftRest").frame.translation, -0.254, 0.3, right.layout.heel.z);
    near(right.car.affordance("accelerator").frame.translation.x, -0.508);
    near(right.car.affordance("rightSteeringGrip").frame.translation.x, -0.381 - 0.19);
  });
});
