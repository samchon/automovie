import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { ITimed } from "../leg-solving/ITimed";
import { relationShares } from "../solve-order/relationShares";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { atMoment } from "../test/trial/atMoment";
import { createBlockRig } from "../test/trial/createBlockRig";
import { momentAt } from "../test/trial/momentAt";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";
import { spanOf } from "../test/trial/spanOf";
import { timeStaging } from "../test/trial/timeStaging";
import { holdBodies } from "./holdBodies";
import { readHolders } from "./readHolders";

const block = (id: string) => placeBody(id, createBlockRig({
  id, half: { x: 0.1, y: 0.1, z: 0.1 }, mass: 1, sites: [],
}), { place: TRIAL_ORIGIN });

const sharesOf = ({ staging, schedule }: ITimed) =>
  schedule.phases.map((_, phase) => relationShares(staging, schedule, phase));

describe("The phases in which each body is held", (): void => {
  test.each([32, 64])("%i bodies that exist for a second each read their own phases alone", (count): void => {
    const timed = timeStaging({
      ...TRIAL_SETTING, id: "short", end: atMoment(`m${count}`),
      bodies: Array.from({ length: count }, (_, i) => ({
        ...block(`b${i}`), exists: spanOf(atMoment(`m${i}`), atMoment(`m${i + 1}`)),
      })),
      statements: Array.from({ length: count + 1 }, (_, i) => momentAt(`m${i}`, i)),
    });
    const { staging, schedule } = timed;
    let reads = 0;
    const phases = new Proxy(schedule.phases, {
      get(target, key, receiver) {
        if (typeof key === "string" && /^\d+$/.test(key)) ++reads;
        return Reflect.get(target, key, receiver);
      },
    });
    const held = holdBodies(staging, { ...schedule, phases }, sharesOf(timed));
    assert.equal(held.length, count);
    for (const [body, { from, to }] of staging.bodies.entries()) {
      const inside = schedule.phases.flatMap(({ interval: { start, end } }, phase) =>
        (start >= schedule.seconds[from]! && end <= schedule.seconds[to]! ? [phase] : []));
      assert.ok(inside.length > 0);
      assert.deepEqual(held[body]!.map((one) => [one.body, one.phase, one.holder]), inside.map((phase) => [body, phase, -1]));
    }
    // Halving, one look at each own phase and one behind the last.
    const most = schedule.phases.length + count * (Math.log2(count) + 4);
    assert.ok(reads <= most, `${reads} phases read, at most ${most}`);
    assert.ok(count * schedule.phases.length > most);
  });

  test("a payload names its carrier in the phases of the relation alone, in one list too", (): void => {
    const timed = timeStaging({
      ...TRIAL_SETTING, id: "carried", end: atMoment("m3"), bodies: [block("hand"), block("cup")],
      statements: [
        ...[0, 1, 2, 3].map((second) => momentAt(`m${second}`, second)),
        {
          type: "relation", id: "holds", during: spanOf(atMoment("m1"), atMoment("m2")), meet: "frames",
          a: onBody("hand"), b: onBody("cup"), lead: 1,
        },
      ],
    });
    const { staging, schedule } = timed;
    const relation = staging.statements.findIndex(({ statement }) => statement.type === "relation");
    const held = holdBodies(staging, schedule, sharesOf(timed));
    for (const { phase, holder, relations } of held[1]!) {
      const { start, end } = schedule.phases[phase]!.interval;
      const isHeld = start >= 1 && end <= 2;
      assert.deepEqual([holder, [...relations]], isHeld ? [relation, [relation]] : [-1, []]);
    }
    assert.ok(held[1]!.some(({ holder }) => holder === relation));
    assert.ok(held[0]!.every(({ holder }) => holder === -1));
    assert.deepEqual(readHolders(staging, schedule), held.flat());
  });

  test("a still pose has its one phase without length", (): void => {
    const timed = timeStaging({
      ...TRIAL_SETTING, id: "still", end: atMoment("end"), bodies: [block("one")],
      statements: [momentAt("end", 1)],
    });
    const schedule = {
      ...timed.schedule,
      seconds: timed.schedule.seconds.map(() => 0),
      phases: [{ ...timed.schedule.phases[0]!, interval: { start: 0, end: 0 } }],
    };
    assert.deepEqual(holdBodies(timed.staging, schedule, sharesOf(timed).slice(0, 1))[0]!.map(({ phase }) => phase), [0]);
  });
});
