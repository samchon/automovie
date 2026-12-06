import type { IAutoMovieAffordance, IAutoMovieModelPart, IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../test/src/support/unit";
import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { AutoMovieArchetypeCar } from "../../vehicles/AutoMovieArchetypeCar";
import { CAR_RECIPE_UNITS } from "./CAR_RECIPE_UNITS";
import { buildCarRear } from "./buildCarRear";
import { layoutCarBody } from "./layoutCarBody";

type Rear = ReturnType<AutoMovieArchetypeBuilder<AutoMovieArchetypeCar.Affordance, AutoMovieArchetypeCar.Dimension>["build"]>;

const BODY: Readonly<Partial<Record<AutoMovieArchetypeCar.Dimension, number>>> = {
  wheelbase: 2.8,
  length: 4.8,
  width: 1.8,
  height: 1.45,
  seatHeight: 0.27,
  bootSwing: 80,
};

function rear(kind: AutoMovieArchetypeCar.Kind, d: Readonly<Partial<Record<AutoMovieArchetypeCar.Dimension, number>>>): Rear {
  const builder = new AutoMovieArchetypeBuilder<AutoMovieArchetypeCar.Affordance, AutoMovieArchetypeCar.Dimension>({
    id: "car",
    name: "car",
    material: "steel",
    draw: new AutoMovieArchetypeDrawSession<AutoMovieArchetypeCar.Dimension>("car", CAR_RECIPE_UNITS, undefined, { kind }),
  });
  buildCarRear(builder, layoutCarBody(kind, 1, d));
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
function box(car: Rear, id: string): { size: IAutoMovieVector3; at: IAutoMovieVector3 } {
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

function check(
  car: Rear,
  id: string,
  size: readonly [number, number, number],
  at: readonly [number, number, number],
): void {
  const found = box(car, id);
  nearVector(found.size, ...size);
  nearVector(found.at, ...at);
}

function ids(car: Rear): string[] {
  return car.affordances.map((affordance: IAutoMovieAffordance): string => affordance.id).sort();
}

describe("buildCarRear", (): void => {
  test("boxes a sedan's boot from the back to the rear, walls to the belt, its lid hinged at the back", (): void => {
    // Back -1.2376, rear -2.486: a 1.2484 m boot whose middle is -1.8618, floor 0.3, belt 0.921.
    const sedan: Rear = rear("sedan", BODY);
    check(sedan, "boot", [1.8, 0.1, 1.2484], [0, 0.35, -1.8618]);
    check(sedan, "boot-left", [0.04, 0.521, 1.2484], [0.88, 0.6605, -1.8618]);
    check(sedan, "boot-right", [0.04, 0.521, 1.2484], [-0.88, 0.6605, -1.8618]);
    check(sedan, "boot-back", [1.8, 0.521, 0.04], [0, 0.6605, -2.466]);
    check(sedan, "boot-lid", [1.76, 0.03, 1.2484], [0, 0.936, -1.8618]);
    const hinge: IAutoMovieAffordance = sedan.affordance("boot");
    assert.equal(hinge.kind, "hinge");
    nearVector(hinge.frame.translation, 0, 0.951, -1.2376);
    assert.equal(hinge.travel, 80);
    assert.deepEqual(hinge.parts, ["boot-lid"]);
    const load: IAutoMovieAffordance = sedan.affordance("load");
    nearVector(load.frame.translation, 0, 0.4, -1.8618);
    near(load.width, 1.72);
    near(load.depth, 1.2084);
    assert.deepEqual(ids(sedan), ["boot", "load"]);
  });

  test("walls a hatchback's boot to the roof and hinges its tailgate under the roof at the rear", (): void => {
    const hatchback: Rear = rear("hatchback", BODY);
    check(hatchback, "boot-left", [0.04, 1.01, 1.2484], [0.88, 0.905, -1.8618]);
    check(hatchback, "boot-roof", [1.8, 0.04, 1.2484], [0, 1.43, -1.8618]);
    check(hatchback, "boot-lid", [1.76, 1.01, 0.04], [0, 0.905, -2.466]);
    nearVector(hatchback.affordance("boot").frame.translation, 0, 1.41, -2.466);
  });

  test("closes a van's load bay behind a bulkhead, leaving the sliding door's opening in the kerb wall", (): void => {
    // Floor 0.42, roof 2.0, the bulkhead 2.6 m inside the rear doors' panel at 0.154.
    const van: Rear = rear("van", {
      ...BODY,
      height: 2,
      sideStep: 0.42,
      loadLength: 2.6,
      sideDoorWidth: 1,
      cargoFloor: 0.55,
    });
    check(van, "bulkhead", [1.8, 1.58, 0.04], [0, 1.21, 0.174]);
    check(van, "cargo-floor", [1.8, 0.13, 2.64], [0, 0.485, -1.166]);
    check(van, "rear-doors", [1.8, 1.45, 0.04], [0, 1.275, -2.466]);
    check(van, "side-driver", [0.04, 1.58, 2.64], [0.88, 1.21, -1.166]);
    check(van, "side-kerb-rear", [0.04, 1.58, 1.64], [-0.88, 1.21, -1.666]);
    const cargo: IAutoMovieAffordance = van.affordance("cargo");
    nearVector(cargo.frame.translation, 0, 0.55, -1.166);
    near(cargo.width, 1.72);
    near(cargo.depth, 2.6);
    assert.deepEqual(ids(van), ["cargo"]);
  });

  test("sets a pickup's bed between sides that fill the body outside it, its tailgate opening to level", (): void => {
    // A 1.8 m bed from the rear at -2.486, its rail 1.25 m up, 1.5 m wide inside a 1.8 m body.
    const pickup: Rear = rear("pickup", { ...BODY, bedLength: 1.8, bedFloor: 0.75, bedDepth: 0.5, bedWidth: 1.5 });
    check(pickup, "cab-back", [1.8, 1.15, 0.04], [0, 0.875, -0.666]);
    check(pickup, "bed-floor", [1.5, 0.06, 1.8], [0, 0.72, -1.586]);
    check(pickup, "bed-left", [0.15, 0.56, 1.8], [0.825, 0.97, -1.586]);
    check(pickup, "bed-right", [0.15, 0.56, 1.8], [-0.825, 0.97, -1.586]);
    check(pickup, "tailgate", [1.5, 0.5, 0.04], [0, 1, -2.466]);
    const hinge: IAutoMovieAffordance = pickup.affordance("tailgate");
    nearVector(hinge.frame.translation, 0, 0.75, -2.466);
    assert.equal(hinge.travel, 90);
    assert.deepEqual(hinge.parts, ["tailgate"]);
    const bed: IAutoMovieAffordance = pickup.affordance("bed");
    nearVector(bed.frame.translation, 0, 0.75, -1.586);
    near(bed.width, 1.5);
    near(bed.depth, 1.8);
  });
});
