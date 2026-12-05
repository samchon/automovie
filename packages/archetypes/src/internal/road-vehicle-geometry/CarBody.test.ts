import type { AutoMovieArchetypeCar as Car } from "../../index";

import { assert, describe, test } from "../../../../../test/src/support/unit";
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

describe("Car body layout", (): void => {
  test("measure the loading bay from inside the van's rear panel", (): void => {
    const van: ICarBodyLayout = layoutCarBody("van", 1, {
      ...dimensions,
      sideStep: 0.42,
      loadLength: 3.1,
    });
    near(van.front, 2.95);
    near(van.rear, -3.05);
    near(van.back, -3.01);
    near(van.pillar, 0.09);
    near(van.reference.y, 0.82);
    near(van.reference.x, 0.381);
  });

  test("place a pickup's rear wall and bed rail from its bed dimensions", (): void => {
    const bed: Readonly<Partial<Record<Car.Dimension, number>>> = {
      ...dimensions,
      bedLength: 1.8,
      bedFloor: 0.75,
      bedDepth: 0.5,
    };
    const pickup: ICarBodyLayout = layoutCarBody("pickup", -1, bed);
    near(pickup.back, -1.25);
    near(pickup.belt, 1.25);
    near(pickup.reference.x, -0.381);
  });
});

function near(actual: number, expected: number): void {
  assert.ok(Math.abs(actual - expected) <= 64 * Number.EPSILON, `Expected ${expected}, got ${actual}`);
}
