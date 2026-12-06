import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { AutoMovieArchetypeCar } from "../../vehicles/AutoMovieArchetypeCar";
import { createCarArchetype } from "./createCarArchetype";

test("fits a Transit the requested tyre and records it", (): void => {
  // A tyre's outer diameter: the rim plus twice the section height, metres.
  for (const [tyre, diameter] of [
    ["r16c", 16 * 0.0254 + 2 * 0.215 * 0.65],
    ["r17c", 17 * 0.0254 + 2 * 0.215 * 0.6],
  ] satisfies [NonNullable<AutoMovieArchetypeCar.IVanParams["tyre"]>, number][]) {
    const van = createCarArchetype({ kind: "van", model: "transitL1", tyre }, 31);
    assert.equal(van.provenance.models.tyre, tyre);
    const drawn: number | undefined = van.dimensions.wheelDiameter;
    assert.ok(drawn !== undefined, `${tyre} sets the wheel diameter`);
    assert.ok(Math.abs(drawn - diameter) <= 1e-12, tyre);
  }
});

test("stands a sedan's driver seat on its own cushion's front top edge at both Class A heights", (): void => {
  // The seating reference sits 0.0975 m below the cushion's top, over a 0.3 m floor.
  for (const [model, height] of [
    ["corolla", 0.127],
    ["camry", 0.405],
  ] satisfies [NonNullable<AutoMovieArchetypeCar.ISedanParams["model"]>, number][]) {
    const car = createCarArchetype({ kind: "sedan", model, seatHeight: height });
    const cushion = car.shapes().find((shape): boolean => shape.id === "cushion-driver");
    assert.ok(cushion?.kind === "box", `${model} has a driver cushion`);
    const { x, y, z } = cushion.transform.position;
    const half = cushion.halfExtents;
    const seat = car.affordance("driverSeat");
    const at = seat.frame.translation;
    assert.ok(Math.max(Math.abs(at.x - x), Math.abs(at.y - (y + half.y)), Math.abs(at.z - (z + half.z))) <= 1e-9, model);
    assert.ok(Math.abs(at.y - (0.3 + height - 0.0975)) <= 1e-9, model);
    const { width, depth } = seat;
    assert.ok(width !== undefined && depth !== undefined, `${model}'s seat states its size`);
    assert.ok(Math.abs(width - 2 * half.x) <= 1e-9, model);
    assert.ok(Math.abs(depth - 2 * half.z) <= 1e-9, model);
  }
});
