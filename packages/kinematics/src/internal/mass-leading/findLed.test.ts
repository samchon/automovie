import type { IAutoMovieRig, IAutoMovieStagingRelation } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { TRIAL_WORLD } from "../test/trial/TRIAL_WORLD";
import { atMoment } from "../test/trial/atMoment";
import { createBlockRig } from "../test/trial/createBlockRig";
import { createCartRig } from "../test/trial/createCartRig";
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
    assert.deepEqual(moving({ ...anchor, hold: { turnY: { type: "open" } } }, wheel), free);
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
