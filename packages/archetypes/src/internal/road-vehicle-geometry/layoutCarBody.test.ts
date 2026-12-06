import type { AutoMovieArchetypeCar as Car } from "../../vehicles/AutoMovieArchetypeCar";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { ICarBodyLayout } from "./ICarBodyLayout";
import { layoutCarBody } from "./layoutCarBody";

const dimensions: Readonly<Partial<Record<Car.Dimension, number>>> = {
  wheelbase: 3.5,
  frontOverhang: 1.2,
  length: 6,
  width: 2.2,
  height: 2.6,
  seatHeight: 0.4,
};

describe("layoutCarBody", (): void => {
  test("splits a sedan's unread overhangs by the measured share and chains its cabin from the front axle", (): void => {
    const sedan: ICarBodyLayout = layoutCarBody("sedan", 1, {
      wheelbase: 2.8,
      length: 4.8,
      width: 1.8,
      height: 1.45,
      seatHeight: 0.27,
    });
    // 2.0 m of overhang, 45.7% of it ahead of the front axle.
    near(sedan.front, 2.314);
    near(sedan.rear, -2.486);
    near(sedan.floor, 0.3);
    near(sedan.half, 0.9);
    near(sedan.top, 1.45);
    // The door 0.5786 m behind the front axle, the pillar a 1.155 m door span behind it.
    near(sedan.door, 0.8214);
    near(sedan.pillar, -0.3336);
    near(sedan.firewall, 1.2119);
    near(sedan.back, -1.2376);
    near(sedan.belt, 0.921);
    near(sedan.window, 1.334);
    // The driver 0.262 m ahead of the pillar, 0.381 m outboard, the seat 0.27 m above the floor.
    near(sedan.reference.x, 0.381);
    near(sedan.reference.y, 0.57);
    near(sedan.reference.z, -0.0716);
    near(sedan.surface, 0.4725);
  });

  test("puts the sedan's heel on the floor, the ball 203 mm up the pedal plane, and the wheel above and behind them", (): void => {
    const sedan: ICarBodyLayout = layoutCarBody("sedan", 1, {
      wheelbase: 2.8,
      length: 4.8,
      width: 1.8,
      height: 1.45,
      seatHeight: 0.27,
    });
    // SAE J1516 at a 270 mm seat height: pedal plane 62.2983 degrees, ball 873.211868 mm ahead of the seating reference.
    near(sedan.pedal, 62.2983);
    near(sedan.ball.z, -0.0716 + 0.873211868);
    near(sedan.heel.y, 0.3);
    const rise: number = sedan.ball.y - sedan.heel.y;
    const run: number = sedan.ball.z - sedan.heel.z;
    near(Math.hypot(rise, run), 0.203);
    near((Math.atan2(rise, run) * 180) / Math.PI, 62.2983);
    near(sedan.wheel.y, 0.946);
    near(sedan.wheel.z, sedan.ball.z - 0.55);
    assert.equal(sedan.heel.x, 0.381);
    assert.equal(sedan.wheel.x, 0.381);
  });

  test("measures the van's loading bay from inside its rear panel", (): void => {
    const van: ICarBodyLayout = layoutCarBody("van", 1, {
      ...dimensions,
      sideStep: 0.42,
      loadLength: 3.1,
    });
    near(van.front, 2.95);
    near(van.rear, -3.05);
    near(van.back, -3.01);
    near(van.pillar, 0.09);
    near(van.floor, 0.42);
    near(van.reference.y, 0.82);
    near(van.reference.x, 0.381);
  });

  test("places a pickup's rear wall and bed rail from its bed and seats a right-hand driver on the other side", (): void => {
    const pickup: ICarBodyLayout = layoutCarBody("pickup", -1, {
      ...dimensions,
      bedLength: 1.8,
      bedFloor: 0.75,
      bedDepth: 0.5,
    });
    near(pickup.back, -1.25);
    near(pickup.belt, 1.25);
    near(pickup.window, 1.663);
    near(pickup.reference.x, -0.381);
  });
});

function near(actual: number, expected: number): void {
  assert.ok(Math.abs(actual - expected) < 1e-12, `Expected ${expected}, got ${actual}`);
}
