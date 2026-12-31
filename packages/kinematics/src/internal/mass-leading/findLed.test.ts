import type {
  IAutoMovieDirections,
  IAutoMovieRig,
  IAutoMovieStagingGoal,
  IAutoMovieStagingRelation,
  IAutoMovieStagingStatement,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { TRIAL_WORLD } from "../test/trial/TRIAL_WORLD";
import { atMoment } from "../test/trial/atMoment";
import { createBlockRig } from "../test/trial/createBlockRig";
import { createCartRig } from "../test/trial/createCartRig";
import { goalOnPlace } from "../test/trial/goalOnPlace";
import { momentAt } from "../test/trial/momentAt";
import { offsetFrom } from "../test/trial/offsetFrom";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";
import { placeGround } from "../test/trial/placeGround";
import { spanOf } from "../test/trial/spanOf";
import { timeStaging } from "../test/trial/timeStaging";
import { turnBy } from "../test/trial/turnBy";
import { findLed } from "./findLed";

test("a rigid load is led by its mass only outside its sliding guide", (): void => {
  const block = createBlockRig({ id: "block", mass: 1, half: { x: 0.1, y: 0.05, z: 0.2 }, sites: [] });
  const guide: IAutoMovieStagingRelation = {
    type: "relation", id: "guide", meet: "frames", a: TRIAL_WORLD, b: onBody("block"),
    during: spanOf(atMoment("early"), atMoment("late")),
    lead: 1, hold: { x: { type: "open" } },
  };
  const moving = (...relations: readonly IAutoMovieStagingRelation[]) => {
    const timed = timeStaging({
      ...TRIAL_SETTING, id: "guided", bodies: [placeBody("block", block)], end: atMoment("end"),
      statements: [
        momentAt("begin", 0), momentAt("early", 0.5), momentAt("mid", 1),
        momentAt("late", 1.5), momentAt("end", 2), ...relations,
      ],
    });
    return findLed(timed).map(({ interval }) => interval);
  };
  const waits = { ...guide, id: "waits", during: spanOf(atMoment("begin"), atMoment("early")), hold: {} };
  const after = { ...guide, id: "after", during: spanOf(atMoment("late"), atMoment("end")), hold: {} };
  assert.deepEqual(moving(), [{ start: 0, end: 2 }]);
  assert.deepEqual(moving(waits, guide, after), []);
  assert.deepEqual(moving(waits, guide), [{ start: 1.5, end: 2 }]);
  assert.deepEqual(moving(guide, after), [{ start: 0, end: 0.5 }]);
  assert.deepEqual(moving(guide), [{ start: 0, end: 0.5 }, { start: 1.5, end: 2 }]);
  assert.deepEqual(moving({ ...guide, a: guide.b, b: guide.a, lead: 0 }), moving(guide));
});

test("a borne root whose goals state its whole way is not led by its mass", (): void => {
  const place = { x: 0, y: 0.5, z: 0 };
  const block = createBlockRig({ id: "block", mass: 1, half: { x: 0.1, y: 0.1, z: 0.1 }, sites: [] });
  for (const id of ["cart", "someone"]) {
    const rig: IAutoMovieRig = { ...createCartRig(id, [{ id: "front", steers: false }]), id };
    const wheel: IAutoMovieStagingRelation = {
      type: "relation", id: "wheel", meet: "frames", during: spanOf(atMoment("begin")),
      a: onBody("ground", "floor"), b: onBody(id, "frontWheel"),
    };
    const end: IAutoMovieStagingGoal = goalOnPlace("ends", atMoment("end"), onBody(id), place);
    const middle: IAutoMovieStagingGoal = goalOnPlace("passes", atMoment("middle"), onBody(id), place);
    const holding = (hold: IAutoMovieDirections): IAutoMovieStagingGoal => {
      assert.ok(end.aim.type === "frame");
      return { ...end, aim: { ...end.aim, hold: { ...end.aim.hold, ...hold } } };
    };
    const moving = (...statements: readonly IAutoMovieStagingStatement[]) => {
      const timed = timeStaging({
        ...TRIAL_SETTING, id: "stated", end: atMoment("end"),
        bodies: [placeBody(id, rig), placeGround(), placeBody("partner", { ...rig, id: "partner" }), placeBody("block", block)],
        statements: [momentAt("begin", 0), momentAt("middle", 1), momentAt("end", 2), ...statements],
      });
      return findLed(timed).filter(({ body }) => body === 0).map(({ interval }) => interval);
    };
    const free = [{ start: 0, end: 2 }];
    assert.deepEqual(moving(wheel, end), [], "its start and one goal");
    assert.deepEqual(moving(end, middle, wheel), [], "statements in another order");
    assert.deepEqual(moving(wheel, holding({ turnY: { type: "held", value: 0 } })), [], "an attitude beside the place");
    assert.deepEqual(moving(wheel, middle), free, "nothing states where it ends");
    assert.deepEqual(moving(wheel, holding({ y: { type: "open" } })), free, "an open height");
    assert.deepEqual(moving(wheel, holding({ x: { type: "bounded", least: -1, most: 1 } })), free, "a side within bounds");
    assert.deepEqual(moving(wheel, holding({ z: { type: "kept", at: atMoment("middle") } })), free, "a side kept from a place that nothing states");
    assert.deepEqual(moving(wheel, { ...end, aim: { ...end.aim, in: onBody(id, "frontWheel") } as typeof end.aim }), free, "a place on its own wheel");
    assert.deepEqual(moving(end), free, "a flight");
    const half: IAutoMovieStagingRelation = { ...wheel, id: "half", during: spanOf(atMoment("begin"), atMoment("middle")) };
    assert.deepEqual(moving(half, end), free, "a flight behind its contact");
    assert.deepEqual(moving(wheel, half, end), free, "another contact that ends on the way");
    assert.deepEqual(moving(wheel, half, middle, end), [], "a contact that ends where a goal states the place");
    const rest: IAutoMovieStagingRelation = { ...wheel, id: "rest", during: spanOf(atMoment("middle"), atMoment("end")) };
    assert.deepEqual(moving(half, rest, middle, end), [], "a load that goes over where a goal states the place");
    assert.deepEqual(moving(half, rest, end), free, "a load that goes over anywhere");
    assert.deepEqual(moving(half, middle, end), free, "a flight behind a stated place");
    const load: IAutoMovieStagingRelation = { ...wheel, id: "load", a: onBody(id), b: onBody("block") };
    assert.deepEqual(moving(wheel, load, end), [], "a load that hangs on it alone");
    assert.deepEqual(moving(wheel, load, { ...load, id: "both", a: onBody("partner") }, end), free, "a load that a partner holds too");
    assert.deepEqual(moving(wheel, { ...wheel, id: "grip", a: onBody("partner") }, end), free, "a partner that moves by itself");
  }
});

test("a fixed root stays on its support when another contact acts through a joint", (): void => {
  const bed = createBlockRig({ id: "block", mass: 8, half: { x: 0.5, y: 0.1, z: 1 }, sites: [] });
  for (const steers of [false, true]) {
    const cart: IAutoMovieRig = createCartRig("cart", [{ id: "front", steers }]);
    const rig: IAutoMovieRig = {
      ...cart,
      links: cart.links.map((link, index) => index === 0 ? { ...link, mass: bed.links[0]!.mass } : link),
    };
    const anchor: IAutoMovieStagingRelation = {
      type: "relation", id: "bed", meet: "frames", during: spanOf(atMoment("begin")),
      a: onBody("ground", "floor"), b: onBody("cart"),
    };
    const wheel: IAutoMovieStagingRelation = { ...anchor, id: "wheel", b: onBody("cart", "frontWheel") };
    const moving = (...relations: readonly IAutoMovieStagingRelation[]) => {
      const timed = timeStaging({
        ...TRIAL_SETTING,
        id: "held",
        bodies: [placeBody("cart", rig), placeGround(), placeBody("block", bed)],
        end: atMoment("end"),
        statements: [
          momentAt("begin", 0), momentAt("early", 0.5), momentAt("middle", 1),
          momentAt("late", 1.5), momentAt("end", 2), ...relations,
        ],
      });
      return findLed(timed).filter(({ body }) => body === 0).map(({ interval }) => interval);
    };
    const free = [{ start: 0, end: 2 }];
    assert.deepEqual(moving(), free);
    assert.deepEqual(moving(wheel), free);
    assert.deepEqual(moving(anchor), []);
    assert.deepEqual(moving(anchor, wheel), []);
    assert.deepEqual(moving(wheel, anchor), []);
    assert.deepEqual(moving({ ...anchor, a: TRIAL_WORLD }, wheel), []);
    assert.deepEqual(moving({ ...anchor, during: spanOf(atMoment("begin"), atMoment("middle")) }, wheel),
      [{ start: 1, end: 2 }]);
    assert.deepEqual(moving({ ...anchor, hold: { turnY: { type: "open" } } }, wheel), [], "a free turn about a place that is held");
    assert.deepEqual(moving({ ...anchor, hold: { y: { type: "open" } } }, wheel), free, "an open height");
    assert.deepEqual(moving({
      ...anchor,
      a: offsetFrom(onBody("ground", "floor"), { x: 0, y: 0, z: 0 }, turnBy("z", 50)),
      hold: { x: { type: "open" } },
    }, wheel), free);
    assert.deepEqual(moving({ ...anchor, a: onBody("block") }, wheel), free);
    assert.deepEqual(moving(anchor, wheel, {
      ...anchor, id: "other", a: TRIAL_WORLD, hold: { y: { type: "held", value: 1 } },
    }), free);
    const spans = [
      ["begin", "middle", [{ start: 1, end: 2 }]],
      ["middle", "end", [{ start: 0, end: 1 }]],
      ["early", "late", [{ start: 0, end: 0.5 }, { start: 1.5, end: 2 }]],
    ] as const;
    for (const [from, to, expected] of spans) {
      const shorter = { ...anchor, during: spanOf(atMoment(from), atMoment(to)) };
      assert.deepEqual(moving(shorter, wheel), expected, `anchor first from ${from} to ${to}`);
      assert.deepEqual(moving(wheel, shorter), expected, `wheel first from ${from} to ${to}`);
    }
  }
});
