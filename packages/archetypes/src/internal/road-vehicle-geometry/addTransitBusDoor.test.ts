import type { IAutoMovieAffordance, IAutoMovieModelPart, IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { AutoMovieArchetypeTransitBus } from "../../vehicles/AutoMovieArchetypeTransitBus";
import type { TransitBusBuilder } from "./TransitBusBuilder";
import { TRANSIT_BUS_CEILING } from "./TRANSIT_BUS_CEILING";
import { TRANSIT_BUS_FLOOR } from "./TRANSIT_BUS_FLOOR";
import { TRANSIT_BUS_HALF_WIDTH } from "./TRANSIT_BUS_HALF_WIDTH";
import { addTransitBusDoor } from "./addTransitBusDoor";

type Bus = ReturnType<TransitBusBuilder["build"]>;

function bus(): TransitBusBuilder {
  return new AutoMovieArchetypeBuilder({
    id: "transitBus",
    name: "low-floor transit bus",
    material: "steel",
    draw: new AutoMovieArchetypeDrawSession<AutoMovieArchetypeTransitBus.Dimension>("transitBus", { aisleWidth: "m" }, undefined),
  });
}

function near(actual: number | undefined, expected: number): void {
  assert.ok(actual !== undefined, `${expected} is stated`);
  assert.ok(Math.abs(actual - expected) < 1e-12, `${actual} is not ${expected}`);
}

/** A box part's size and centre. */
function box(built: Bus, id: string): { size: IAutoMovieVector3; at: IAutoMovieVector3 } {
  const part: IAutoMovieModelPart | undefined = built.parts.find(
    (candidate: IAutoMovieModelPart): boolean => candidate.id === id,
  );
  assert.ok(part !== undefined, `${id} is built`);
  const { geometry, transform } = part;
  assert.ok(geometry.type === "primitive" && geometry.shape.type === "box", `${id} is a box`);
  assert.ok(transform !== null, `${id} is placed`);
  const { width, height, depth } = geometry.shape;
  return { size: { x: width, y: height, z: depth }, at: transform.translation };
}

describe("addTransitBusDoor", (): void => {
  const builder: TransitBusBuilder = bus();
  addTransitBusDoor(builder, {
    z: 3,
    leader: "frontDoor",
    follower: "frontDoorFollower",
    aperture: "frontDoorway",
    threshold: "frontThreshold",
    rail: "frontGrabRail",
    railDirection: -1,
  });
  const built: Bus = builder.build(1000);

  test("slides the two 0.45 m leaves apart from the bay's middle, the follower matching the leader", (): void => {
    const leader: IAutoMovieAffordance = built.affordance("frontDoor");
    const follower: IAutoMovieAffordance = built.affordance("frontDoorFollower");
    near(leader.frame.translation.z, 3.225);
    near(follower.frame.translation.z, 2.775);
    near(leader.travel, 0.45);
    assert.deepEqual(follower.follows, { type: "ratio", id: "frontDoor", ratio: 1 });
    assert.equal(leader.follows, undefined);
    assert.deepEqual(leader.parts, ["frontDoor-panel", "frontDoor-window", "frontDoor-cap"]);
  });

  test("opens a 0.9 by 2.06 m doorway in the left side at floor height", (): void => {
    const doorway: IAutoMovieAffordance = built.affordance("frontDoorway");
    near(doorway.frame.translation.x, -TRANSIT_BUS_HALF_WIDTH);
    near(doorway.frame.translation.y, TRANSIT_BUS_FLOOR);
    near(doorway.width, 0.9);
    near(doorway.height, 2.06);
  });

  test("stands the grab rail floor to ceiling beyond the doorway, on the rail's side", (): void => {
    const rail: IAutoMovieAffordance = built.affordance("frontGrabRail");
    near(rail.frame.translation.z, 3 - (0.45 + 0.18));
    near(rail.length, TRANSIT_BUS_CEILING - TRANSIT_BUS_FLOOR);
    near(rail.aperture, 1.375 * 0.0254);
  });
});
