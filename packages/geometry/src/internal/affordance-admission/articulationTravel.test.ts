import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieAffordance } from "@automovie/interface";

import { articulationTravel } from "./articulationTravel";

const affordance = (value: object): IAutoMovieAffordance => value as IAutoMovieAffordance;

// A door hinge in [0, 90] and a handle that turns twice the door's angle.
const door = affordance({ id: "door", kind: "hinge", travel: 90 });
const handle = affordance({
  id: "handle",
  kind: "hinge",
  travel: 180,
  follows: { id: "door", type: "ratio", ratio: 2, reversible: true },
});
const lid = affordance({ id: "lid", kind: "hinge", travel: 30 });
const all: IAutoMovieAffordance[] = [door, handle, lid];

describe("articulationTravel", (): void => {
  test("rejects non-finite coordinates and each infeasible follower along the requested chain", () => {
    const crank = affordance({ id: "crank", kind: "crank" });
    const gear = affordance({ id: "gear", kind: "crank", follows: { id: "crank", type: "ratio", ratio: 2 } });
    const linked = [crank, gear];
    for (const value of [NaN, Infinity, -Infinity]) {
      assert.equal(articulationTravel(linked, { crank: value }, "crank"), null);
      assert.equal(articulationTravel(all, { door: value }, "handle"), null);
    }
    assert.equal(articulationTravel(linked, { crank: Number.MAX_VALUE }, "gear"), null);
    assert.equal(articulationTravel(linked, { crank: 720 }, "gear"), 1440);
    const short = affordance({ ...handle, travel: 80 });
    assert.equal(articulationTravel([door, short], { door: 45 }, "handle"), null);
    assert.equal(articulationTravel([door, short], { door: 40 }, "handle"), 80);
  });

  test("an independent joint reads its authored travel", (): void => {
    assert.equal(articulationTravel(all, { door: 45 }, "door"), 45);
  });

  test("a follower maps its leader's travel through the coupling", (): void => {
    assert.equal(articulationTravel(all, { door: 45 }, "handle"), 90);
  });

  test("a reversible follower's input drives its leader", (): void => {
    assert.equal(articulationTravel(all, { handle: 90 }, "door"), 45);
  });

  test("a degree with no input rests at zero, ignoring other degrees", (): void => {
    assert.equal(articulationTravel(all, {}, "handle"), 0);
    assert.equal(articulationTravel(all, { lid: 10 }, "door"), 0);
  });

  test("two inputs on one degree of freedom are refused", (): void => {
    assert.equal(articulationTravel(all, { door: 45, handle: 90 }, "door"), null);
  });

  test("an out-of-range or one-way input is refused", (): void => {
    assert.equal(articulationTravel(all, { door: 91 }, "door"), null);
    const oneWay = affordance({ ...handle, follows: { id: "door", type: "ratio", ratio: 2 } });
    assert.equal(articulationTravel([door, oneWay], { handle: 90 }, "door"), null);
  });

  test("an unknown or non-articulating joint has no travel", (): void => {
    assert.equal(articulationTravel(all, {}, "missing"), null);
    const deck = affordance({ id: "deck", kind: "surface" });
    assert.equal(articulationTravel([...all, deck], {}, "deck"), null);
  });
});
