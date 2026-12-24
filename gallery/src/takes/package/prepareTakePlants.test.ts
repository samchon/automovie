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
    performer: "bob", part: "leftFoot", kind: "plant", support: { kind: "ground" }, start: 0, end: 1, ...contact,
  };
  return prepareTakePlants(
    [authored],
    ["ada", "bob"],
    2,
    { orders, ...packed.value },
    (frame) => frame / FPS,
  );
}

/**
 * 1. A planted foot is held for the whole contact, whatever it stands on.
 * 2. Only the frames on which the stored part rests are held, so a foot that
 *    still rolls keeps its recorded path.
 * 3. A hand that hangs the body is held; one that only carries a cup, or
 *    strikes, is not.
 * 4. A part that keeps its place on a turning deck or on another person's bone is
 *    held there. A foot that slides on the deck is not, and neither is a hand on
 *    a prop that follows a hand.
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

  describe("on a support that moves", () => {
    /** A deck that travels and turns, with a foot at a place of it for each frame. */
    function ride(
      along: readonly number[],
      support: Contact["support"],
      attachments: SceneTrack.IAttachment[] = [],
    ): ReturnType<typeof prepareTakePlants> {
      const orders: string[][] = [["leftFoot"], ["chest"], ["frame"]];
      const packed = SceneTrack.encode(along.map((x: number, frame: number): SceneTrack.IPlacement[][] => {
        const angle: number = 0.2 * frame;
        const deck: { x: number; z: number } = { x: 0.3 * frame, z: -0.1 * frame };
        const foot: { x: number; z: number } = {
          x: deck.x + x * Math.cos(angle), z: deck.z - x * Math.sin(angle),
        };
        const turn: number = Math.sin(angle / 2);
        const w: number = Math.cos(angle / 2);
        // A figure is stored with X and Z exchanged, a prop as it stands.
        return [
          [{ bone: "leftFoot", position: { x: foot.z, y: 0.5, z: foot.x }, rotation: { x: 0, y: 0, z: 0, w: 1 } }],
          [{ bone: "chest", position: { x: deck.z, y: 0, z: deck.x }, rotation: { x: 0, y: -turn, z: 0, w } }],
          [{ bone: "frame", position: { x: deck.x, y: 0, z: deck.z }, rotation: { x: 0, y: turn, z: 0, w } }],
        ];
      }), orders);
      assert(packed.success);
      return prepareTakePlants(
        [{ performer: "ada", part: "leftFoot", kind: "plant", support, start: 0, end: 1 }],
        ["ada", "bob", "deck"], 2, { orders, attachments, ...packed.value },
        (frame: number): number => frame / FPS,
      );
    }
    const still: readonly number[] = [2, 2, 2, 2, 2];

    test("holds the part in the frame of the prop or the bone that carries it", () => {
      assert.deepEqual(ride(still, { kind: "prop", subject: "deck" }).get("ada"), [
        { bone: "leftFoot", start: 0, end: 1, carrier: { group: 2, bone: "frame" } },
      ]);
      const chest = [{ bone: "leftFoot", start: 0, end: 1, carrier: { group: 1, bone: "chest" } }];
      assert.deepEqual(ride(still, { kind: "person", subject: "bob", type: "bone", bone: "chest" }).get("ada"), chest);
      assert.deepEqual(ride(still, { kind: "person", subject: "bob", type: "region", region: "sternum" }).get("ada"), chest);
    });

    test("leaves a part that slides, that names the ground or whose prop follows a hand", () => {
      assert.deepEqual(ride([2, 2, 2, 2.1, 2.2], { kind: "prop", subject: "deck" }).get("ada"), [
        { bone: "leftFoot", start: 0, end: 0.625, carrier: { group: 2, bone: "frame" } },
      ]);
      assert.equal(ride(still, { kind: "ground" }).size, 0);
      const origin = { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };
      assert.equal(ride(still, { kind: "prop", subject: "deck" }, [{
        group: 2, figure: 1, bone: "chest", start: 0, end: 1, local: origin, closed: origin, released: origin,
      }]).size, 0);
    });
  });
});
