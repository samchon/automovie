import type {
  IAutoMovieAffordance,
  IAutoMovieBody,
  IAutoMovieModelPart,
  IAutoMovieVector3,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { createTransitBusArchetype } from "./createTransitBusArchetype";

// The New Flyer Xcelsior 40-foot figures the bus is drawn from, in inches:
// 102 wide, 482 long over the body, a 14-inch floor, 95 inches of headroom,
// a 283.75-inch wheelbase with the front axle 3.5 m ahead of centre, and
// 305/70R22.5 tyres.
const INCH: number = 0.0254;
const HALF_WIDTH: number = 51 * INCH;
const END: number = 241 * INCH;
const FLOOR: number = 14 * INCH;
const CEILING: number = FLOOR + 95 * INCH;
const AXLES: readonly number[] = [3.5, 3.5 - 283.75 * INCH];
const RADIUS: number = 11.25 * INCH + 0.305 * 0.7;

function near(actual: number, expected: number, label: string): void {
  assert.ok(
    Math.abs(actual - expected) <= 1e-9,
    `${label}: ${actual} is not ${expected}`,
  );
}

function nearVector(
  actual: IAutoMovieVector3,
  expected: IAutoMovieVector3,
  label: string,
): void {
  near(actual.x, expected.x, `${label} x`);
  near(actual.y, expected.y, `${label} y`);
  near(actual.z, expected.z, `${label} z`);
}

interface IBoxPart {
  depth: number;
  at: IAutoMovieVector3;
}

function boxPart(part: IAutoMovieModelPart): IBoxPart {
  const geometry: IAutoMovieModelPart["geometry"] = part.geometry;
  assert.ok(
    geometry.type === "primitive" && geometry.shape.type === "box",
    `${part.id} is a box`,
  );
  assert.ok(part.transform !== null, `${part.id} is placed`);
  return { depth: geometry.shape.depth, at: part.transform.translation };
}

describe("createTransitBusArchetype", (): void => {
  test("weighs 27,750 lb and, unseeded, lays the 0.59 m aisle the length of the floor", (): void => {
    const bus = createTransitBusArchetype();
    const body: IAutoMovieBody | null = bus.body;
    assert.ok(body !== null, "the bus has a body");
    near(body.mass, 27_750 * 0.45359237, "mass");
    const aisle: IAutoMovieAffordance = bus.affordance("aisle");
    assert.equal(aisle.kind, "surface");
    assert.equal(aisle.width, 0.59);
    const depth: number | undefined = aisle.depth;
    assert.ok(depth !== undefined, "the aisle states its depth");
    // The floor between the two 70 mm end walls.
    near(depth, 2 * END - 0.14, "aisle depth");
    nearVector(aisle.frame.translation, { x: 0, y: FLOOR, z: 0 }, "aisle");
  });

  test("draws a seeded aisle within the brochure's 559 to 610 mm and publishes it", (): void => {
    for (let seed: number = 1; seed <= 24; ++seed) {
      const bus = createTransitBusArchetype({}, seed);
      const width: number | undefined = bus.affordance("aisle").width;
      assert.ok(width !== undefined, `seed ${seed} aisle width`);
      assert.ok(width >= 0.559 && width <= 0.61, `seed ${seed}: ${width}`);
      assert.equal(bus.dimensions.aisleWidth, width, `seed ${seed}`);
    }
  });

  test("opens both curbside doorways 0.9 m by 2.06 m, each follower leaf coupled one to one", (): void => {
    const bus = createTransitBusArchetype();
    for (const [door, z] of [
      ["front", 5.05],
      ["rear", -1.35],
    ] satisfies ["front" | "rear", number][]) {
      const doorway: IAutoMovieAffordance = bus.affordance(`${door}Doorway`);
      assert.equal(doorway.kind, "aperture");
      assert.equal(doorway.width, 0.9);
      assert.equal(doorway.height, 2.06);
      nearVector(
        doorway.frame.translation,
        { x: -HALF_WIDTH, y: FLOOR, z },
        `${door} doorway`,
      );
      const leader: IAutoMovieAffordance = bus.affordance(`${door}Door`);
      assert.equal(leader.kind, "slider");
      assert.equal(leader.travel, 0.45);
      assert.equal(leader.follows, undefined);
      const follower: IAutoMovieAffordance = bus.affordance(
        `${door}DoorFollower`,
      );
      assert.equal(follower.travel, 0.45);
      assert.deepEqual(follower.follows, {
        type: "ratio",
        id: `${door}Door`,
        ratio: 1,
      });
    }
  });

  test("stands each 1 3/8 in grab pole floor to ceiling, 0.63 m beyond its doorway into the vestibule", (): void => {
    const bus = createTransitBusArchetype();
    for (const [door, z] of [
      ["front", 5.05 - 0.63],
      ["rear", -1.35 + 0.63],
    ] satisfies ["front" | "rear", number][]) {
      const rail: IAutoMovieAffordance = bus.affordance(`${door}GrabRail`);
      assert.equal(rail.kind, "bar");
      assert.equal(rail.grip, "power");
      const aperture: number | undefined = rail.aperture;
      const length: number | undefined = rail.length;
      assert.ok(aperture !== undefined && length !== undefined, door);
      near(aperture, 1.375 * INCH, `${door} pole diameter`);
      near(length, 95 * INCH, `${door} pole length`);
      nearVector(
        rail.frame.translation,
        { x: -0.63, y: (FLOOR + CEILING) / 2, z },
        `${door} pole`,
      );
    }
  });

  test("keeps every outer deck strip clear of the tyres while the centre deck runs end to end", (): void => {
    const bus = createTransitBusArchetype();
    const strips: IBoxPart[] = bus.parts
      .filter((part: IAutoMovieModelPart): boolean =>
        part.id.startsWith("deck-edge-"),
      )
      .map(boxPart);
    // Three runs, aft, between the axles and fore, on each side.
    assert.equal(strips.length, 6);
    for (const strip of strips)
      for (const axle of AXLES)
        assert.ok(
          strip.at.z + strip.depth / 2 <= axle - RADIUS ||
            strip.at.z - strip.depth / 2 >= axle + RADIUS,
          `strip at ${strip.at.z} clears the tyre at ${axle}`,
        );
    const deck: IAutoMovieModelPart | undefined = bus.parts.find(
      (part: IAutoMovieModelPart): boolean => part.id === "deck",
    );
    assert.ok(deck !== undefined, "the centre deck is laid");
    near(boxPart(deck).depth, 2 * END, "centre deck length");
  });

  test("divides the street wall into the fewest window bays of at most 1.45 m", (): void => {
    const bus = createTransitBusArchetype();
    const windows: number = bus.parts.filter(
      (part: IAutoMovieModelPart): boolean =>
        /^street-window-\d+$/.test(part.id),
    ).length;
    // 12.243 m of body: eight bays would be 1.53 m each, nine are 1.36 m.
    assert.equal(windows, 9);
  });
});
