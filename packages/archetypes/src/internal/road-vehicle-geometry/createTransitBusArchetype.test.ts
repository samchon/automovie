import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieAffordance, IAutoMovieModelPart, IAutoMovieResult, IAutoMovieVector3 } from "@automovie/interface";
import { vclose } from "@automovie/config";

import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import { requireArchetypeFixture } from "../seeded-parameters/requireArchetypeFixture";
import { createTransitBusArchetype } from "./createTransitBusArchetype";

type Bus = Extract<ReturnType<typeof createTransitBusArchetype>, IAutoMovieResult.ISuccess<unknown>>["value"];
const DOORS = ["front", "rear"] as const;

function near(actual: number, expected: number, label: string): void {
  assert.ok(Math.abs(actual - expected) <= 1e-9, `${label}: ${actual} is not ${expected}`);
}

function same(actual: IAutoMovieVector3, expected: IAutoMovieVector3, label: string): void {
  assert.ok(vclose(actual, expected, 1e-9), `${label}: ${JSON.stringify(actual)} is not ${JSON.stringify(expected)}`);
}

/** A placed box part's size and centre. */
function box(bus: Bus, id: string): { width: number; height: number; depth: number; x: number; y: number; z: number } {
  const found: IAutoMovieModelPart | undefined = bus.parts.find((candidate) => candidate.id === id);
  assert.ok(found !== undefined && found.transform !== null && found.geometry.type === "primitive" && found.geometry.shape.type === "box", id);
  const { width, height, depth } = found.geometry.shape;
  return { width, height, depth, ...found.transform.translation };
}

/** A placed part's centre. */
function centre(bus: Bus, id: string): IAutoMovieVector3 {
  const found: IAutoMovieModelPart | undefined = bus.parts.find((candidate) => candidate.id === id);
  assert.ok(found?.transform, id);
  return found.transform.translation;
}

describe("createTransitBusArchetype", (): void => {
  const bus = requireArchetypeFixture(createTransitBusArchetype());

  test("leaves the stated aisle between the opposing cushions", (): void => {
    const street = box(bus, "street-0.98-cushion--1");
    const curb = box(bus, "curb-0.98-cushion-1");
    near(street.x - street.width / 2 - (curb.x + curb.width / 2), bus.affordance("aisle").width!, "aisle");
  });

  test("faces the seat forward, outside the aisle", (): void => {
    const aisle: IAutoMovieAffordance = bus.affordance("aisle");
    const seat: IAutoMovieAffordance = bus.affordance("seat");
    assert.ok(seat.frame.translation.x - seat.width! / 2 >= aisle.width! / 2 - 1e-6, "outside the aisle");
    same(AutoMovieArchetypeFrame.axis(seat.frame, "z"), { x: 0, y: 0, z: 1 }, "seat faces forward");
  });

  test("boards ahead of the front axle and alights between the axles, over a floor that reaches the doorway", (): void => {
    const front: number = centre(bus, "tyre-front-1").z;
    const rear: number = centre(bus, "tyre-rear-1").z;
    assert.ok(bus.affordance("frontDoorway").frame.translation.z > front);
    assert.ok(bus.affordance("rearDoorway").frame.translation.z < front && bus.affordance("rearDoorway").frame.translation.z > rear);
    for (const door of DOORS) {
      const doorway: IAutoMovieAffordance = bus.affordance(`${door}Doorway`);
      const threshold: IAutoMovieAffordance = bus.affordance(`${door}Threshold`);
      const edge = box(bus, door === "front" ? "deck-edge-fore--1" : "deck-edge-mid--1");
      same(AutoMovieArchetypeFrame.axis(doorway.frame, "z"), { x: -1, y: 0, z: 0 }, `${door} doorway faces the curb`);
      near(edge.x + edge.width / 2, -box(bus, "deck").width / 2, `${door} edge meets the deck`);
      near(edge.y + edge.height / 2, threshold.frame.translation.y, `${door} edge top`);
      assert.ok(Math.abs(edge.z - doorway.frame.translation.z) + doorway.width! / 2 < edge.depth / 2, `${door} edge under the doorway`);
    }
  });

  test("keeps each grab pole clear of the aisle and of the route through its doorway", (): void => {
    for (const door of DOORS) {
      const rail: IAutoMovieAffordance = bus.affordance(`${door}GrabRail`);
      const doorway: IAutoMovieAffordance = bus.affordance(`${door}Doorway`);
      assert.ok(-rail.frame.translation.x - rail.aperture! / 2 > bus.affordance("aisle").width! / 2, `${door} pole clears the aisle`);
      assert.ok(Math.abs(rail.frame.translation.z - doorway.frame.translation.z) - rail.aperture! / 2 > doorway.width! / 2, `${door} pole clears the doorway`);
      same(AutoMovieArchetypeFrame.axis(rail.frame, "x"), { x: 0, y: 1, z: 0 }, `${door} pole upright`);
    }
  });

  test("opens both leaves of a doorway away from its middle while the other doorway stays shut", (): void => {
    for (const door of DOORS) {
      const other = door === "front" ? "rear" : "front";
      const z: number = bus.affordance(`${door}Doorway`).frame.translation.z;
      const posed: Bus = requireArchetypeFixture(bus.articulate(door === "front" ? { frontDoor: 0.45 } : { rearDoor: 0.45 }));
      const leader = box(posed, `${door}Door-panel`);
      const follower = box(posed, `${door}DoorFollower-panel`);
      near(leader.z - leader.depth / 2, z + 0.45, `${door} leader`);
      near(follower.z + follower.depth / 2, z - 0.45, `${door} follower`);
      same(centre(posed, `${other}Door-panel`), centre(bus, `${other}Door-panel`), `${other} leader`);
    }
  });
});
