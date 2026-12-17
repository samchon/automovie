import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { test } from "vitest";

import { requireArchetypeFixture } from "../seeded-parameters/requireArchetypeFixture";
import { archetypeExtent } from "../test/archetypes/archetypeExtent";
import { createElevatorArchetype } from "./createElevatorArchetype";

// A millimetre, the tolerance of #3368 for a placed contact.
const MM: number = 1e-3;

test("lays ADA's inside plan with a clear entrance under the roof", (): void => {
  for (const seed of [0, 8, 21]) {
    const car = requireArchetypeFixture(createElevatorArchetype({}, seed));
    const back: number = archetypeExtent(car, "z", ["back"]).high;
    // ADA Table 407.4.1, centred door: 80 in wide, 54 in to the door, 51 in to
    // the front return.
    near(
      archetypeExtent(car, "x", ["side-left"]).low -
        archetypeExtent(car, "x", ["side-right"]).high,
      2.03,
    );
    near(archetypeExtent(car, "z", ["leftDoor-leaf"]).low - back, 1.37);
    near(archetypeExtent(car, "z", ["return-left"]).low - back, 1.295);
    const entrance = car.affordance("entrance");
    assert.ok(entrance.height! < archetypeExtent(car, "y", ["roof"]).low);
    near(
      archetypeExtent(car, "x", ["return-left"]).low -
        archetypeExtent(car, "x", ["return-right"]).high,
      entrance.width!,
    );
  }
});

test("slides each leaf by half the clear width from the middle", (): void => {
  for (const seed of [0, 8, 21]) {
    const car = requireArchetypeFixture(createElevatorArchetype({}, seed));
    const half: number = car.affordance("entrance").width! / 2;
    near(
      archetypeExtent(car, "x", ["leftDoor-leaf"]).low,
      archetypeExtent(car, "x", ["rightDoor-leaf"]).high,
    );
    const open = requireArchetypeFixture(
      car.articulate({
        leftDoor: car.affordance("leftDoor").travel!,
        rightDoor: car.affordance("rightDoor").travel!,
      }),
    );
    near(archetypeExtent(open, "x", ["leftDoor-leaf"]).low, half);
    near(archetypeExtent(open, "x", ["rightDoor-leaf"]).high, -half);
  }
});

test("puts the call button on the +X front return's landing face", (): void => {
  const lift = requireArchetypeFixture(createElevatorArchetype({}, 4));
  const at = lift.affordance("call").frame.translation;
  assert.ok(at.x > lift.affordance("entrance").width! / 2);
  assert.ok(at.x < archetypeExtent(lift, "x", ["return-left"]).high);
  assert.ok(at.z > archetypeExtent(lift, "z", ["return-left"]).high - 1e-9);
});

function near(got: number, wanted: number): void {
  assert.ok(nclose(got, wanted, MM), `${got}, ${wanted} expected`);
}
