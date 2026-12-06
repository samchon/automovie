import type { IAutoMovieAffordance, IAutoMovieModelPart, IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { AutoMovieArchetypeCar } from "../../vehicles/AutoMovieArchetypeCar";
import { CAR_RECIPE_UNITS } from "./CAR_RECIPE_UNITS";
import { addCarCabinSeat } from "./addCarCabinSeat";
import { layoutCarBody } from "./layoutCarBody";

type Cabin = ReturnType<AutoMovieArchetypeBuilder<AutoMovieArchetypeCar.Affordance, AutoMovieArchetypeCar.Dimension>["build"]>;

/** One seat at (0.4, 0.5, 0.2), 0.5 m wide, in a sedan whose backs recline by `recline`. */
function seat(recline: number, footrests?: IAutoMovieAffordance["footrests"]): Cabin {
  const builder = new AutoMovieArchetypeBuilder<AutoMovieArchetypeCar.Affordance, AutoMovieArchetypeCar.Dimension>({
    id: "car",
    name: "car",
    material: "steel",
    draw: new AutoMovieArchetypeDrawSession<AutoMovieArchetypeCar.Dimension>("car", CAR_RECIPE_UNITS, undefined),
  });
  addCarCabinSeat(
    builder,
    layoutCarBody("sedan", 1, { wheelbase: 2.8, length: 4.8, width: 1.8, height: 1.45, seatHeight: 0.27, recline }),
    "driverSeat",
    "driver",
    { x: 0.4, y: 0.5, z: 0.2 },
    0.5,
    footrests,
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

describe("addCarCabinSeat", (): void => {
  test("lays a 0.48 m cushion under the reference, ahead of a back 0.1 m behind it", (): void => {
    const car: Cabin = seat(20);
    // The back's face is at z 0.1: the cushion spans 0.1 to 0.58 under y 0.5.
    const cushion = box(car, "cushion-driver");
    nearVector(cushion.size, 0.5, 0.12, 0.48);
    nearVector(cushion.at, 0.4, 0.44, 0.34);
    const back = box(car, "backrest-driver");
    nearVector(back.size, 0.5, 0.6, 0.1);
    nearVector(back.at, 0.4, 0.8, 0.05);
  });

  test("seats the sitter on the cushion's front edge with the given footrests", (): void => {
    const car: Cabin = seat(20, { left: "driverLeftRest", right: "accelerator" });
    const sitting: IAutoMovieAffordance = car.affordance("driverSeat");
    assert.equal(sitting.kind, "seat");
    nearVector(sitting.frame.translation, 0.4, 0.5, 0.58);
    near(sitting.width, 0.5);
    near(sitting.depth, 0.48);
    near(sitting.back, 0.6);
    assert.deepEqual(sitting.footrests, { left: "driverLeftRest", right: "accelerator" });
    assert.equal(sitting.handholds, undefined);
  });

  test("hinges the back at the cushion's rear edge only when it reclines", (): void => {
    const hinge: IAutoMovieAffordance = seat(20).affordance("driverSeatBack");
    assert.equal(hinge.kind, "hinge");
    nearVector(hinge.frame.translation, 0.4, 0.5, 0.1);
    assert.equal(hinge.travel, 20);
    assert.deepEqual(hinge.parts, ["backrest-driver"]);
    assert.deepEqual(
      seat(0).affordances.map((affordance: IAutoMovieAffordance): string => affordance.id),
      ["driverSeat"],
    );
  });
});
