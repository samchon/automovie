import type { IAutoMovieAffordance, IAutoMovieModelPart, IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { AutoMovieArchetypeCar } from "../../vehicles/AutoMovieArchetypeCar";
import { CAR_RECIPE_UNITS } from "./CAR_RECIPE_UNITS";
import type { ICarBodyLayout } from "./ICarBodyLayout";
import { addCarCabinDoor } from "./addCarCabinDoor";
import { layoutCarBody } from "./layoutCarBody";

type Cabin = ReturnType<AutoMovieArchetypeBuilder<AutoMovieArchetypeCar.Affordance, AutoMovieArchetypeCar.Dimension>["build"]>;

// The sedan's layout: half width 0.9, floor 0.3, belt 0.921, window top 1.334, door 0.8214, pillar -0.3336, back -1.2376.
const SEDAN: ICarBodyLayout = layoutCarBody("sedan", 1, {
  wheelbase: 2.8,
  length: 4.8,
  width: 1.8,
  height: 1.45,
  seatHeight: 0.27,
  doorSwing: 70,
});

function door(
  role: "driver" | "passenger" | "rearLeft" | "rearRight",
  sign: number,
  hinge: number,
  end: number,
  pillar: boolean,
): Cabin {
  const builder = new AutoMovieArchetypeBuilder<AutoMovieArchetypeCar.Affordance, AutoMovieArchetypeCar.Dimension>({
    id: "car",
    name: "car",
    material: "steel",
    draw: new AutoMovieArchetypeDrawSession<AutoMovieArchetypeCar.Dimension>("car", CAR_RECIPE_UNITS, undefined),
  });
  addCarCabinDoor(builder, SEDAN, role, sign, hinge, end, pillar);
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

function part(car: Cabin, id: string): IAutoMovieModelPart | undefined {
  return car.parts.find((candidate: IAutoMovieModelPart): boolean => candidate.id === id);
}

/** A box part's size and centre. */
function box(car: Cabin, id: string): { size: IAutoMovieVector3; at: IAutoMovieVector3 } {
  const found: IAutoMovieModelPart | undefined = part(car, id);
  assert.ok(found !== undefined, `${id} is built`);
  const { geometry, transform } = found;
  assert.ok(geometry.type === "primitive" && geometry.shape.type === "box", `${id} is a box`);
  assert.ok(transform !== null, `${id} is placed`);
  const { width, height, depth } = geometry.shape;
  return { size: { x: width, y: height, z: depth }, at: transform.translation };
}

describe("addCarCabinDoor", (): void => {
  const driver: Cabin = door("driver", 1, 0.8214, -0.3336, true);

  test("hangs the leaf between its hinge and rear stations, floor to belt, with a pillar at its rear edge", (): void => {
    const leaf = box(driver, "door-driver");
    nearVector(leaf.size, 0.04, 0.621, 1.155);
    nearVector(leaf.at, 0.9, 0.6105, 0.2439);
    const hinge: IAutoMovieAffordance = driver.affordance("driverDoor");
    assert.equal(hinge.kind, "hinge");
    nearVector(hinge.frame.translation, 0.9, 0.6105, 0.8214);
    assert.equal(hinge.travel, 70);
    assert.deepEqual(hinge.parts, ["door-driver", "door-handle-driver"]);
    assert.ok(part(driver, "pillar-mid-driver") !== undefined);
  });

  test("puts the handle 0.08 m under the belt and 0.12 m ahead of the rear edge, riding its door", (): void => {
    const handle: IAutoMovieAffordance = driver.affordance("driverDoorHandle");
    assert.equal(handle.kind, "handle");
    nearVector(handle.frame.translation, 0.93, 0.841, -0.2136);
    near(handle.length, 0.12);
    assert.equal(handle.rides, "driverDoor");
  });

  test("opens the doorway floor to window top over the door's length", (): void => {
    const opening: IAutoMovieAffordance = driver.affordance("driverAperture");
    nearVector(opening.frame.translation, 0.9, 0.3, 0.2439);
    near(opening.width, 1.155);
    near(opening.height, 1.034);
  });

  test("slides the window 0.03 m inside each edge down the belt-to-top height, riding the door", (): void => {
    const glass = box(driver, "window-driver");
    nearVector(glass.size, 0.01, 0.413, 1.095);
    nearVector(glass.at, 0.9, 1.1275, 0.2439);
    const slider: IAutoMovieAffordance = driver.affordance("driverWindow");
    assert.equal(slider.kind, "slider");
    near(slider.travel, 0.413);
    assert.equal(slider.rides, "driverDoor");
    const opening: IAutoMovieAffordance = driver.affordance("driverWindowOpening");
    near(opening.width, 1.095);
    near(opening.height, 0.413);
    assert.equal(opening.rides, "driverWindow");
  });

  test("gives a rear door a sill inside its panel and no pillar when told none stands there", (): void => {
    const rear: Cabin = door("rearRight", -1, -0.3336, -1.2376, false);
    nearVector(box(rear, "door-rear-right").at, -0.9, 0.6105, -0.7856);
    const sill: IAutoMovieAffordance = rear.affordance("rearRightSill");
    assert.equal(sill.kind, "surface");
    nearVector(sill.frame.translation, -0.88, 0.3, -0.7856);
    near(sill.width, 0.904);
    near(sill.depth, 0.04);
    assert.ok(part(rear, "pillar-mid-rear-right") === undefined);
    assert.ok(!driver.affordances.some((affordance: IAutoMovieAffordance): boolean => affordance.id.endsWith("Sill")));
  });
});
