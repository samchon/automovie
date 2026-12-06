import type { IAutoMovieModelPart } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieArchetypeRailCarriage } from "../../vehicles/AutoMovieArchetypeRailCarriage";
import { createPlatformRailCarriageArchetype } from "./createPlatformRailCarriageArchetype";

const FOOT: number = 0.3048;
const DEPTH: number = 11 * FOOT;
const LENGTH: number = 75 * FOOT;
const FLOOR: number = AutoMovieArchetypeRailCarriage.REFERENCE.floor;
const EDGE: number = AutoMovieArchetypeRailCarriage.REFERENCE.width / 2 + 0.075;

function near(actual: number | undefined, expected: number): void {
  assert.ok(actual !== undefined, `${expected} is stated`);
  assert.ok(Math.abs(actual - expected) < 1e-9, `${actual} is not ${expected}`);
}

/** A box part's faces across the track, its bottom and top, and its ends. */
function slab(parts: readonly IAutoMovieModelPart[], id: string): {
  inner: number;
  outer: number;
  bottom: number;
  top: number;
  length: number;
  centre: number;
} {
  const part: IAutoMovieModelPart | undefined = parts.find(
    (candidate: IAutoMovieModelPart): boolean => candidate.id === id,
  );
  assert.ok(part !== undefined, `${id} is built`);
  const { geometry, transform } = part;
  assert.ok(geometry.type === "primitive" && geometry.shape.type === "box", `${id} is a box`);
  const box = geometry.shape;
  assert.ok(transform !== null, `${id} is placed`);
  const at = transform.translation;
  return {
    inner: at.x - box.width / 2,
    outer: at.x + box.width / 2,
    bottom: at.y - box.height / 2,
    top: at.y + box.height / 2,
    length: box.depth,
    centre: at.z,
  };
}

describe("createPlatformRailCarriageArchetype", (): void => {
  const platform = createPlatformRailCarriageArchetype();

  test("stands an 11 by 75 ft slab off the carriage's side, its top level with the carriage floor", (): void => {
    const strip = slab(platform.parts, "platform-edge-strip");
    const deck = slab(platform.parts, "platform-deck");
    near(strip.inner, EDGE);
    near(strip.outer - strip.inner, FOOT);
    near(deck.inner, strip.outer);
    near(deck.outer, EDGE + DEPTH);
    for (const part of [strip, deck]) {
      near(part.bottom, 0);
      near(part.top, FLOOR);
      near(part.length, LENGTH);
      near(part.centre, 0);
    }
  });

  test("offers the deck's top as a surface and its edge as a ledge along the track", (): void => {
    const surface = platform.affordance("platform");
    assert.equal(surface.kind, "surface");
    near(surface.frame.translation.x, EDGE + DEPTH / 2);
    near(surface.frame.translation.y, FLOOR);
    near(surface.frame.translation.z, 0);
    near(surface.width, DEPTH);
    near(surface.depth, LENGTH);
    const ledge = platform.affordance("platformEdge");
    assert.equal(ledge.kind, "ledge");
    near(ledge.frame.translation.x, EDGE);
    near(ledge.frame.translation.y, FLOOR);
    near(ledge.length, LENGTH);
  });

  test("weighs the slab as concrete at 2400 kg per cubic metre", (): void => {
    assert.ok(platform.body !== null, "the slab is a body");
    near(platform.body.mass, 2400 * DEPTH * LENGTH * FLOOR);
  });

  test("keeps an authored id", (): void => {
    assert.equal(platform.id, "railPlatform");
    assert.equal(createPlatformRailCarriageArchetype({ id: "bay" }).id, "bay");
  });
});
