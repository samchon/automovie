import type { IAutoMovieAffordance, IAutoMovieModelPart, IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../test/src/support/unit";
import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { AutoMovieArchetypeCar } from "../../vehicles/AutoMovieArchetypeCar";
import { CAR_RECIPE_UNITS } from "./CAR_RECIPE_UNITS";
import { doorsCarCabin } from "./doorsCarCabin";
import { layoutCarBody } from "./layoutCarBody";

type Cabin = ReturnType<AutoMovieArchetypeBuilder<AutoMovieArchetypeCar.Affordance, AutoMovieArchetypeCar.Dimension>["build"]>;

const BODY: Readonly<Partial<Record<AutoMovieArchetypeCar.Dimension, number>>> = {
  wheelbase: 2.8,
  length: 4.8,
  width: 1.8,
  height: 1.45,
  seatHeight: 0.27,
  doorSwing: 70,
};

function doors(kind: AutoMovieArchetypeCar.Kind, d: Readonly<Partial<Record<AutoMovieArchetypeCar.Dimension, number>>>): Cabin {
  const builder = new AutoMovieArchetypeBuilder<AutoMovieArchetypeCar.Affordance, AutoMovieArchetypeCar.Dimension>({
    id: "car",
    name: "car",
    material: "steel",
    draw: new AutoMovieArchetypeDrawSession<AutoMovieArchetypeCar.Dimension>("car", CAR_RECIPE_UNITS, undefined, { kind }),
  });
  doorsCarCabin(builder, layoutCarBody(kind, 1, d));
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

function ids(car: Cabin): string[] {
  return car.affordances.map((affordance: IAutoMovieAffordance): string => affordance.id).sort();
}

describe("doorsCarCabin", (): void => {
  // The sedan's layout: half width 0.9, floor 0.3, belt 0.921, window top 1.334, door 0.8214, pillar -0.3336, back -1.2376.
  const sedan: Cabin = doors("sedan", BODY);

  test("hangs the driver's leaf between the front door station and the middle pillar, floor to belt", (): void => {
    const leaf = box(sedan, "door-driver");
    nearVector(leaf.size, 0.04, 0.621, 1.155);
    nearVector(leaf.at, 0.9, 0.6105, 0.2439);
    const hinge: IAutoMovieAffordance = sedan.affordance("driverDoor");
    assert.equal(hinge.kind, "hinge");
    nearVector(hinge.frame.translation, 0.9, 0.6105, 0.8214);
    assert.equal(hinge.travel, 70);
    assert.deepEqual(hinge.parts, ["door-driver", "door-handle-driver"]);
    assert.ok(part(sedan, "pillar-mid-driver") !== undefined, "the middle pillar stands at the driver's door's rear edge");
  });

  test("puts the handle 0.08 m under the belt and 0.12 m ahead of the rear edge, riding its door", (): void => {
    const handle: IAutoMovieAffordance = sedan.affordance("driverDoorHandle");
    assert.equal(handle.kind, "handle");
    nearVector(handle.frame.translation, 0.93, 0.841, -0.2136);
    near(handle.length, 0.12);
    assert.equal(handle.rides, "driverDoor");
  });

  test("opens the doorway floor to window top over the door's length", (): void => {
    const opening: IAutoMovieAffordance = sedan.affordance("driverAperture");
    nearVector(opening.frame.translation, 0.9, 0.3, 0.2439);
    near(opening.width, 1.155);
    near(opening.height, 1.034);
  });

  test("slides the window 0.03 m inside each edge down the belt-to-top height, riding the door", (): void => {
    const glass = box(sedan, "window-driver");
    nearVector(glass.size, 0.01, 0.413, 1.095);
    nearVector(glass.at, 0.9, 1.1275, 0.2439);
    const slider: IAutoMovieAffordance = sedan.affordance("driverWindow");
    assert.equal(slider.kind, "slider");
    near(slider.travel, 0.413);
    assert.equal(slider.rides, "driverDoor");
    const opening: IAutoMovieAffordance = sedan.affordance("driverWindowOpening");
    near(opening.width, 1.095);
    near(opening.height, 0.413);
    assert.equal(opening.rides, "driverWindow");
  });

  test("mirrors the passenger's door to the other side", (): void => {
    nearVector(box(sedan, "door-passenger").at, -0.9, 0.6105, 0.2439);
    nearVector(sedan.affordance("passengerDoorHandle").frame.translation, -0.93, 0.841, -0.2136);
  });

  test("hangs the rear doors from the middle pillar to the back with a sill and no pillar of their own", (): void => {
    const leaf = box(sedan, "door-rear-left");
    nearVector(leaf.size, 0.04, 0.621, 0.904);
    nearVector(leaf.at, 0.9, 0.6105, -0.7856);
    const sill: IAutoMovieAffordance = sedan.affordance("rearLeftSill");
    assert.equal(sill.kind, "surface");
    nearVector(sill.frame.translation, 0.88, 0.3, -0.7856);
    near(sill.width, 0.904);
    near(sill.depth, 0.04);
    nearVector(sedan.affordance("rearRightSill").frame.translation, -0.88, 0.3, -0.7856);
    assert.ok(part(sedan, "pillar-mid-rear-left") === undefined);
    assert.ok(part(sedan, "pillar-mid-rear-right") === undefined);
  });

  test("gives a van a kerb-side sliding door ending at its bulkhead instead of rear doors", (): void => {
    const van: Cabin = doors("van", { ...BODY, sideStep: 0.42, loadLength: 2.6, sideDoorWidth: 1, sideDoorHeight: 1.3 });
    const leaf = box(van, "door-sliding");
    nearVector(leaf.size, 0.04, 1.3, 1);
    nearVector(leaf.at, -0.9, 1.07, -0.346);
    const slider: IAutoMovieAffordance = van.affordance("slidingDoor");
    assert.equal(slider.kind, "slider");
    near(slider.travel, 1);
    assert.deepEqual(slider.parts, ["door-sliding"]);
    const opening: IAutoMovieAffordance = van.affordance("slidingAperture");
    nearVector(opening.frame.translation, -0.9, 0.42, -0.346);
    near(opening.width, 1);
    near(opening.height, 1.3);
    assert.ok(!ids(van).some((id: string): boolean => id.startsWith("rear")));
  });
});
