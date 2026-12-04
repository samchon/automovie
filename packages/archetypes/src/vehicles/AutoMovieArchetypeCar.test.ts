import { assert, describe, test } from "../../../../tooling/test-runner/src/support/unit";
import { AutoMovieArchetypeCar as Car } from "../index";

describe("Car catalogue", (): void => {
  test("locate the driver seat at the front edge of its selected cushion", (): void => {
    for (const [model, seatHeight] of [["corolla", 0.127], ["camry", 0.405]] as const) {
      const car = Car.create({ kind: "sedan", model, seatHeight });
      const cushion = car.shapes().find((shape) => shape.id === "cushion-driver");
      assert.ok(cushion?.kind === "box", model);
      const seat = car.affordance("driverSeat");
      const at = seat.frame.translation;
      const { x, y, z } = cushion.transform.position;
      const half = cushion.halfExtents;
      assert.ok(Math.hypot(at.x - x, at.y - y - half.y, at.z - z - half.z) <= 1e-9, model);
      assert.ok(Math.abs(at.y - (0.3 + seatHeight - 0.0975)) <= 1e-9, model);
      assert.ok(Math.abs(seat.width! - 2 * half.x) <= 1e-9, model);
      assert.ok(Math.abs(seat.depth! - 2 * half.z) <= 1e-9, model);
    }
  });

  test("record the requested Transit tyre option", (): void => {
    const van = Car.create({ kind: "van", model: "transitL1", tyre: "r17c" }, 31);
    assert.equal(van.provenance.models.tyre, "r17c");
  });
});
