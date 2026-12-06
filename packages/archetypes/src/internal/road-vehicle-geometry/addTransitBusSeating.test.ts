import type { IAutoMovieAffordance, IAutoMovieModelPart, IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { AutoMovieArchetypeTransitBus } from "../../vehicles/AutoMovieArchetypeTransitBus";
import type { TransitBusBuilder } from "./TransitBusBuilder";
import { addTransitBusSeating } from "./addTransitBusSeating";

type Bus = ReturnType<TransitBusBuilder["build"]>;

/** The seating alone on a 0.35 m floor beside a 0.6 m aisle, its supports dark. */
function seating(): Bus {
  const builder: TransitBusBuilder = new AutoMovieArchetypeBuilder({
    id: "transitBus",
    name: "low-floor transit bus",
    material: "steel",
    draw: new AutoMovieArchetypeDrawSession<AutoMovieArchetypeTransitBus.Dimension>(
      "transitBus",
      { aisleWidth: "m" },
      undefined,
    ),
  });
  addTransitBusSeating(builder, 0.35, 0.6, { color: "#111111" });
  return builder.build(1000);
}

function near(actual: number, expected: number): void {
  assert.ok(Math.abs(actual - expected) < 1e-12, `${actual} is not ${expected}`);
}

function nearVector(actual: IAutoMovieVector3, x: number, y: number, z: number): void {
  near(actual.x, x);
  near(actual.y, y);
  near(actual.z, z);
}

/** A box part's size and centre. */
function box(bus: Bus, id: string): { size: IAutoMovieVector3; at: IAutoMovieVector3 } {
  const part: IAutoMovieModelPart | undefined = bus.parts.find(
    (candidate: IAutoMovieModelPart): boolean => candidate.id === id,
  );
  assert.ok(part !== undefined, `${id} is laid`);
  const { geometry, transform } = part;
  assert.ok(geometry.type === "primitive" && geometry.shape.type === "box", `${id} is a box`);
  assert.ok(transform !== null, `${id} is placed`);
  const { width, height, depth } = geometry.shape;
  return { size: { x: width, y: height, z: depth }, at: transform.translation };
}

function has(bus: Bus, id: string): boolean {
  return bus.parts.some((part: IAutoMovieModelPart): boolean => part.id === id);
}

describe("addTransitBusSeating", (): void => {
  const bus: Bus = seating();

  test("lays seven street-side and four curb-side pairs, each a support, two cushions and two backs", (): void => {
    assert.equal(bus.parts.length, 55);
    for (const z of [-2.42, -1.57, -0.72, 0.13, 0.98, 1.83, 2.68]) assert.ok(has(bus, `street-${z}-support`), `street ${z}`);
    for (const z of [-2.42, 0.98, 1.83, 2.68]) assert.ok(has(bus, `curb-${z}-support`), `curb ${z}`);
    for (const z of [-1.57, -0.72, 0.13]) assert.ok(!has(bus, `curb-${z}-support`), `no curb ${z}`);
  });

  test("seats a street pair a seat outboard of the aisle, its wall-side pad 12 mm narrower", (): void => {
    const post = box(bus, "street-0.98-support");
    nearVector(post.size, 0.1, 0.4, 0.26);
    nearVector(post.at, 0.71, 0.55, 0.765);
    const aisle = box(bus, "street-0.98-cushion--1");
    nearVector(aisle.size, 0.41, 0.06, 0.43);
    nearVector(aisle.at, 0.505, 0.78, 0.765);
    const wall = box(bus, "street-0.98-cushion-1");
    nearVector(wall.size, 0.398, 0.06, 0.43);
    nearVector(wall.at, 0.915, 0.78, 0.765);
    const back = box(bus, "street-0.98-back--1");
    nearVector(back.size, 0.41, 0.46, 0.07);
    nearVector(back.at, 0.505, 1.04, 0.515);
  });

  test("mirrors a curb pair across the aisle, narrowing its own wall-side pad", (): void => {
    nearVector(box(bus, "curb-0.98-support").at, -0.71, 0.55, 0.765);
    const wall = box(bus, "curb-0.98-cushion--1");
    nearVector(wall.size, 0.398, 0.06, 0.43);
    nearVector(wall.at, -0.915, 0.78, 0.765);
    const aisle = box(bus, "curb-0.98-cushion-1");
    nearVector(aisle.size, 0.41, 0.06, 0.43);
    nearVector(aisle.at, -0.505, 0.78, 0.765);
  });

  test("offers the seat on the street pair's aisle pad at its front edge", (): void => {
    assert.equal(bus.affordances.length, 1);
    const seat: IAutoMovieAffordance = bus.affordance("seat");
    assert.equal(seat.kind, "seat");
    nearVector(seat.frame.translation, 0.505, 0.81, 0.98);
    assert.equal(seat.width, 0.41);
    assert.equal(seat.depth, 0.43);
    assert.equal(seat.back, 0.46);
  });
});
