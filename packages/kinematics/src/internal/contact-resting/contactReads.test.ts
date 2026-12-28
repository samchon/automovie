import type { IAutoMovieStagingStatement } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { atMoment } from "../test/trial/atMoment";
import { createCartRig } from "../test/trial/createCartRig";
import { createReachRig } from "../test/trial/createReachRig";
import { momentAt } from "../test/trial/momentAt";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";
import { placeGround } from "../test/trial/placeGround";
import { spanOf } from "../test/trial/spanOf";
import { timeStaging } from "../test/trial/timeStaging";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { leadsOfRolling } from "./leadsOfRolling";
import { prepareMeetings } from "./prepareMeetings";
import { prepareTouchPairs } from "./prepareTouchPairs";

function countReads<T>(items: readonly T[]) {
  let reads = 0;
  const list = new Proxy(items, {
    get(target, key, receiver) {
      if (typeof key === "string" && /^\d+$/.test(key)) ++reads;
      return Reflect.get(target, key, receiver);
    },
  });
  return { list, visits: () => reads };
}

for (const count of [8, 16]) {
  test(`known touches of ${count} pairs keep both orders`, () => {
    const items = Array.from({ length: count }, (_, body) => ({
      a: { body, link: 0 }, b: { body: body + 1, link: 1 }, second: body,
    }));
    const { list, visits } = countReads([...items, ...items]);
    const read = prepareTouchPairs(list);
    assert.equal(visits(), 0);
    for (const item of items) {
      assert.deepEqual(read(item.a, item.b), [item, item]);
      assert.deepEqual(read(item.b, item.a), [item, item]);
      assert.deepEqual(read(item.a, item.a), []);
    }
    assert.ok(visits() <= list.length, String(visits()));
  });

  test(`active meetings of ${count} links share the same law order`, () => {
    const rig = createReachRig("arm", Array.from({ length: count }, () => "x" as const), 0.1, 0);
    const timed = timeStaging({
      ...TRIAL_SETTING, id: "laws", end: atMoment("end"),
      bodies: [placeBody("a", rig), placeBody("b", rig)],
      statements: [momentAt("begin", 0), momentAt("end", 1),
        ...["first", "second"].map((id) => ({
          type: "meeting" as const, id, during: spanOf(atMoment("begin")),
          law: { type: "solid" as const }, a: { bodies: ["a"] }, b: { bodies: ["b"] },
        })),
      ],
    });
    const { list, visits } = countReads(timed.staging.statements);
    const at = prepareMeetings({ ...timed, staging: { ...timed.staging, statements: list } }, 0.5);
    for (let link = 0; link < count; ++link) {
      assert.deepEqual(at({ body: 0, link }).map(({ statement }) => statement), [3, 2]);
      assert.equal(at({ body: 1, link })[0]!.isSecond, true);
    }
    assert.ok(visits() <= 3 * list.length, String(visits()));
  });

  test(`independent wheels on ${count} carts read their own declarations`, () => {
    const carts = Array.from({ length: count }, (_, i) => "cart" + i);
    const timed = timeStaging({
      ...TRIAL_SETTING, id: "rolls", end: atMoment("end"),
      bodies: [placeGround(), ...carts.map((id) => placeBody(id, createCartRig(id, [{ id: "rear" }]), {
        place: { position: { x: 0, y: 0.25, z: 0 }, rotation: TRIAL_ORIGIN.rotation },
      }))],
      statements: [momentAt("begin", 0), momentAt("end", 4),
        ...carts.flatMap((id): IAutoMovieStagingStatement[] => [{
          type: "keys", id: "turn" + id, body: id, pace: { type: "keyed" },
          keys: [
            { at: atMoment("begin"), values: [{ of: "rearHub", axis: "turn", value: 0 }] },
            { at: atMoment("end"), values: [{ of: "rearHub", axis: "turn", value: 360 }] },
          ],
        }, {
          type: "relation", id: "roll" + id, during: spanOf(atMoment("begin"), atMoment("end")),
          a: onBody("ground", "floor"), b: onBody(id, "rearTread"), meet: "surfaces",
          hold: { turnX: { type: "open" }, turnY: { type: "open" }, turnZ: { type: "open" } },
        }]),
      ],
    });
    const expected = leadsOfRolling(timed);
    assert.equal(expected.layers.length, count);
    const { list, visits } = countReads(timed.staging.statements);
    assert.deepEqual(leadsOfRolling({ ...timed, staging: { ...timed.staging, statements: list } }), expected);
    assert.ok(visits() <= 12 * list.length, String(visits()));
  });
}
