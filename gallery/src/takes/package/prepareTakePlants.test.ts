import type { IAutoMoviePerformanceReader } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { SceneTrack } from "../../scenes/SceneTrack";
import { prepareTakePlants } from "./prepareTakePlants";

type Contact = Parameters<typeof prepareTakePlants>[0][number];

/** Frames a second of the fixture. */
const FPS: number = 4;

/** Two figures whose left foot and right hand stand at a height for each frame. */
function read(heights: readonly number[], contact: Partial<IAutoMoviePerformanceReader.IContact>) {
  const frames = heights.map((y) =>
    ["ada", "bob"].map(() =>
      ["leftFoot", "rightHand"].map((bone) => ({
        bone,
        position: { x: 0, y, z: 0 },
        rotation: { x: 0, y: 0, z: 0, w: 1 },
      })),
    ),
  );
  const orders = [["leftFoot", "rightHand"], ["leftFoot", "rightHand"]];
  const packed = SceneTrack.encode(frames, orders);
  assert(packed.success);
  const authored: Contact = {
    performer: "bob", part: "leftFoot", kind: "plant", start: 0, end: 1, ...contact,
  };
  return prepareTakePlants(
    [authored],
    [{ subject: "ada" }, { subject: "bob" }],
    { orders, ...packed.value },
    (frame) => frame / FPS,
  );
}

/**
 * 1. A planted foot is held for the whole contact, whatever it stands on.
 * 2. Only the frames on which the stored part rests are held, so a foot that
 *    still rolls, or one on a moving deck, keeps its recorded path.
 * 3. A hand that hangs the body is held; one that only carries a cup, or
 *    strikes, is not.
 */
describe("prepareTakePlants", () => {
  test("holds a resting part through its contact", () => {
    assert.deepEqual([...read([0.3, 0.3, 0.3, 0.3, 0.3], {})], [
      ["bob", [{ bone: "leftFoot", start: 0, end: 1 }]],
    ]);
  });

  test("leaves the frames on which the part moves", () => {
    assert.deepEqual(read([0, 0.1, 0.1, 0.1, 0], {}).get("bob"), [
      { bone: "leftFoot", start: 0.125, end: 0.875 },
    ]);
    assert.equal(read([0, 0.1, 0.2, 0.3, 0.4], {}).size, 0);
  });

  test("keeps to the contact when the part rests longer", () => {
    assert.deepEqual(read([0, 0, 0, 0, 0], { start: 0.2, end: 0.8 }).get("bob"), [
      { bone: "leftFoot", start: 0.2, end: 0.8 },
    ]);
  });

  test("reads which contacts carry the body", () => {
    const still: readonly number[] = [1, 1, 1, 1, 1];
    assert.equal(read(still, { part: "rightHand", kind: "grip" }).size, 0);
    assert.equal(read(still, { part: "rightHand", kind: "strike" }).size, 0);
    assert.equal(read(still, { part: "rightHand", kind: "plant", load: 0 }).size, 0);
    assert.equal(read(still, { part: "rightHand", kind: "grip", load: 0.5 }).get("bob")?.length, 1);
    assert.equal(read(still, { part: "rightHand", kind: "bear" }).get("bob")?.length, 1);
  });
});
