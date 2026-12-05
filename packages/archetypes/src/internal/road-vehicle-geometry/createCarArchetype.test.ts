import { assert, test } from "../../../../../test/src/support/unit";
import { createCarArchetype } from "./createCarArchetype";

test("stands a sedan's driver seat on its own cushion's front top edge at both Class A heights", (): void => {
  // The seating reference sits 0.0975 m below the cushion's top, over a 0.3 m floor.
  for (const [model, height] of [
    ["corolla", 0.127],
    ["camry", 0.405],
  ] as const) {
    const car = createCarArchetype({ kind: "sedan", model, seatHeight: height });
    const cushion = car.shapes().find((shape): boolean => shape.id === "cushion-driver");
    assert.ok(cushion?.kind === "box", `${model} has a driver cushion`);
    const { x, y, z } = cushion.transform.position;
    const half = cushion.halfExtents;
    const seat = car.affordance("driverSeat");
    const at = seat.frame.translation;
    assert.ok(Math.max(Math.abs(at.x - x), Math.abs(at.y - (y + half.y)), Math.abs(at.z - (z + half.z))) <= 1e-9, model);
    assert.ok(Math.abs(at.y - (0.3 + height - 0.0975)) <= 1e-9, model);
    assert.ok(Math.abs(seat.width! - 2 * half.x) <= 1e-9, model);
    assert.ok(Math.abs(seat.depth! - 2 * half.z) <= 1e-9, model);
  }
});
