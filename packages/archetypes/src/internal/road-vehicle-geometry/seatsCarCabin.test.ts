import type { IAutoMovieAffordance, IAutoMovieModelPart, IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { AutoMovieArchetypeCar } from "../../vehicles/AutoMovieArchetypeCar";
import { CAR_RECIPE_UNITS } from "./CAR_RECIPE_UNITS";
import { layoutCarBody } from "./layoutCarBody";
import { seatsCarCabin } from "./seatsCarCabin";

type Cabin = ReturnType<AutoMovieArchetypeBuilder<AutoMovieArchetypeCar.Affordance, AutoMovieArchetypeCar.Dimension>["build"]>;

function cabin(kind: AutoMovieArchetypeCar.Kind, recline: number): Cabin {
  const builder = new AutoMovieArchetypeBuilder<AutoMovieArchetypeCar.Affordance, AutoMovieArchetypeCar.Dimension>({
    id: "car",
    name: "car",
    material: "steel",
    draw: new AutoMovieArchetypeDrawSession<AutoMovieArchetypeCar.Dimension>("car", CAR_RECIPE_UNITS, undefined),
  });
  seatsCarCabin(
    builder,
    layoutCarBody(kind, 1, {
      wheelbase: 2.8,
      length: 4.8,
      width: 1.8,
      height: 1.45,
      seatHeight: 0.27,
      recline,
      ...(kind === "van" ? { sideStep: 0.42, loadLength: 2.6 } : {}),
    }),
  );
  return builder.build(1000);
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

/** A box part's size and centre. */
function box(car: Cabin, id: string): { size: IAutoMovieVector3; at: IAutoMovieVector3 } {
  const part: IAutoMovieModelPart | undefined = car.parts.find(
    (candidate: IAutoMovieModelPart): boolean => candidate.id === id,
  );
  assert.ok(part !== undefined, `${id} is built`);
  const { geometry, transform } = part;
  assert.ok(geometry.type === "primitive" && geometry.shape.type === "box", `${id} is a box`);
  assert.ok(transform !== null, `${id} is placed`);
  const { width, height, depth } = geometry.shape;
  return { size: { x: width, y: height, z: depth }, at: transform.translation };
}

function ids(car: Cabin): string[] {
  return car.affordances.map((affordance: IAutoMovieAffordance): string => affordance.id);
}

describe("seatsCarCabin", (): void => {
  // The sedan's seating reference 0.381 m outboard, 0.0716 m behind the root, over a cushion 0.4725 m up.
  const sedan: Cabin = cabin("sedan", 20);

  test("lays the driver's cushion ahead of a back 0.1 m behind the seating reference", (): void => {
    const cushion = box(sedan, "cushion-driver");
    nearVector(cushion.size, 0.5, 0.12, 0.48);
    nearVector(cushion.at, 0.381, 0.4125, 0.0684);
    const back = box(sedan, "backrest-driver");
    nearVector(back.size, 0.5, 0.6, 0.1);
    nearVector(back.at, 0.381, 0.7725, -0.2216);
  });

  test("seats the driver on the cushion's front edge, feet on the rest and accelerator, a hand on the wheel", (): void => {
    const seat: IAutoMovieAffordance = sedan.affordance("driverSeat");
    assert.equal(seat.kind, "seat");
    nearVector(seat.frame.translation, 0.381, 0.4725, 0.3084);
    near(seat.width, 0.5);
    near(seat.depth, 0.48);
    near(seat.back, 0.6);
    assert.deepEqual(seat.footrests, { left: "driverLeftRest", right: "accelerator" });
    assert.deepEqual(seat.handholds, { right: "rightSteeringGrip" });
  });

  test("mirrors the passenger across the centreline on their own rests, holding nothing", (): void => {
    const seat: IAutoMovieAffordance = sedan.affordance("passengerSeat");
    nearVector(seat.frame.translation, -0.381, 0.4725, 0.3084);
    assert.deepEqual(seat.footrests, { left: "passengerLeftRest", right: "passengerRightRest" });
    assert.equal(seat.handholds, undefined);
  });

  test("centres the rear bench 0.203 m ahead of the rear door's trailing edge, 0.3 m narrower than the body", (): void => {
    const seat: IAutoMovieAffordance = sedan.affordance("rearSeat");
    nearVector(seat.frame.translation, 0, 0.4725, -0.6546);
    near(seat.width, 1.5);
    assert.equal(seat.footrests, undefined);
    nearVector(box(sedan, "cushion-rear").at, 0, 0.4125, -0.8946);
  });

  test("hinges each back at the cushion's rear edge through the drawn recline", (): void => {
    for (const [id, name, x, z] of [
      ["driverSeatBack", "driver", 0.381, -0.1716],
      ["passengerSeatBack", "passenger", -0.381, -0.1716],
      ["rearSeatBack", "rear", 0, -1.1346],
    ] satisfies [AutoMovieArchetypeCar.Affordance, string, number, number][]) {
      const hinge: IAutoMovieAffordance = sedan.affordance(id);
      assert.equal(hinge.kind, "hinge");
      nearVector(hinge.frame.translation, x, 0.4725, z);
      assert.equal(hinge.travel, 20);
      assert.deepEqual(hinge.parts, [`backrest-${name}`]);
    }
  });

  test("gives a van no rear bench and a back that does not recline no hinge", (): void => {
    const van: Cabin = cabin("van", 0);
    assert.deepEqual(ids(van).sort(), ["driverSeat", "passengerSeat"]);
    assert.ok(!van.parts.some((part: IAutoMovieModelPart): boolean => part.id.endsWith("-rear")));
  });
});
