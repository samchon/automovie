import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { pressurePhysicalStancePressureCommand } from "./pressurePhysicalStancePressureCommand";

describe("pressurePhysicalStancePressureCommand", () => {
  // IHMC CenterOfPressureCommandCalculator: the foot whose outer side holds
  // the point takes it; the left sole has the larger x; the weight is 15.
  const box = (x: number) => [
    { x: x - 0.05, y: 0, z: -0.1 },
    { x: x + 0.05, y: 0, z: -0.1 },
    { x: x + 0.05, y: 0, z: 0.1 },
    { x: x - 0.05, y: 0, z: 0.1 },
  ];
  const right = { limb: 2, origin: { x: -0.1, y: 0, z: 0 }, outline: box(-0.1) };
  const left = { limb: 1, origin: { x: 0.1, y: 0, z: 0 }, outline: box(0.1) };
  const at = (x: number) => ({ x, y: 0, z: 0 });

  test("commands nothing without contact", () => {
    assert.deepEqual(pressurePhysicalStancePressureCommand([], at(0)), {});
  });

  test("gives a single contact the command", () => {
    assert.deepEqual(pressurePhysicalStancePressureCommand([right], at(5)), {
      pressure: { point: at(5), weight: 15, limb: 2 },
    });
  });

  test("gives the foot whose outer half holds the point the command", () => {
    assert.equal(pressurePhysicalStancePressureCommand([right, left], at(0.12)).pressure?.limb, 1);
    assert.equal(pressurePhysicalStancePressureCommand([right, left], at(-0.12)).pressure?.limb, 2);
  });

  test("shares the command for an inner or outside point", () => {
    assert.deepEqual(pressurePhysicalStancePressureCommand([right, left], at(0.08)), {
      pressure: { point: at(0.08), weight: 15 },
    });
    assert.deepEqual(pressurePhysicalStancePressureCommand([right, left], at(0.3)), {
      pressure: { point: at(0.3), weight: 15 },
    });
  });
});
