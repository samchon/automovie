import type { IAutoMovieStagingStatement } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { ITimed } from "../leg-solving/ITimed";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { atMoment } from "../test/trial/atMoment";
import { createBlockRig } from "../test/trial/createBlockRig";
import { momentAt } from "../test/trial/momentAt";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";
import { spanOf } from "../test/trial/spanOf";
import { timeStaging } from "../test/trial/timeStaging";
import { drawRig } from "../test/drawRig";
import { wishFrame } from "../test/wishFrame";
import { findTargets } from "./findTargets";
import { prepareTargetTimes } from "./prepareTargetTimes";

const block = (id: string) => placeBody(id, createBlockRig({
  id, half: { x: 0.1, y: 0.1, z: 0.1 }, mass: 1, sites: [],
}), { place: TRIAL_ORIGIN });

/** A block that stays at the origin of the world for a while. */
const stay = (id: string, body: string, from: string, to: string): IAutoMovieStagingStatement => ({
  type: "relation", id, meet: "frames", a: { type: "world" }, b: onBody(body),
  during: spanOf(atMoment(from), atMoment(to)),
});

const wish = (id: string, body: string, at: string): IAutoMovieStagingStatement =>
  wishFrame({ id, of: onBody(body), hold: { x: 0 }, when: { type: "moment", at: atMoment(at) } });

/** Count how often a row of the declarations is taken. */
function watch(timed: ITimed, visit: () => void): ITimed {
  const statements = new Proxy(timed.staging.statements, {
    get(target, key, receiver) {
      if (typeof key === "string" && /^\d+$/.test(key)) visit();
      return Reflect.get(target, key, receiver);
    },
  });
  return { ...timed, staging: { ...timed.staging, statements } };
}

describe("The one sweep of a resolved clock", (): void => {
  test("a singleton key at birth survives while the preceding track ends", () => {
    const timed = timeStaging({
      ...TRIAL_SETTING, id: "birth", end: atMoment("end"),
      bodies: [placeBody("arm", drawRig([-1, 0]), { place: TRIAL_ORIGIN })],
      statements: [
        momentAt("start", 0), momentAt("cut", 1), momentAt("end", 2),
        ...[["start", "cut"], ["cut"]].map((times, index): IAutoMovieStagingStatement => ({
          type: "keys", id: "keys-" + index, body: "arm", rank: index, pace: { type: "keyed" },
          keys: times.map((id) => ({ at: atMoment(id), values: [{ of: "j1", value: 5 }] })),
        })),
      ],
    });
    const begin = timed.schedule.seconds.indexOf(1);
    assert.ok(begin > 0);
    const index = timed.staging.statements.findIndex(({ statement }) => statement.id === "keys-1");
    assert.ok(index >= 0);
    const { rows } = prepareTargetTimes({ ...timed, begin });
    assert.deepEqual(rows.map(({ second, statements, active }) => [second, statements, active]), [[1, [index], [index]]]);
  });

  test.each([16, 32])("%i seconds give each row its members with a bounded number of visits", (count) => {
    // Even rows last three seconds, so each second has some that end, begin and go on.
    const timed = timeStaging({
      ...TRIAL_SETTING, id: "rows", end: atMoment(`m${count}`), bodies: [block("a"), block("b")],
      statements: [
        ...Array.from({ length: count + 1 }, (_, i) => momentAt(`m${i}`, i)),
        ...Array.from({ length: count }, (_, i) => i % 2
          ? wish(`w${i}`, "b", `m${i}`)
          : stay(`s${i}`, "a", `m${i}`, `m${Math.min(count, i + 3)}`)),
      ],
    });
    let visits = 0;
    const { rows } = prepareTargetTimes(watch(timed, () => { ++visits; }));
    const { staging: { statements }, schedule: { seconds } } = timed;
    // One visit for the row and one for its interval, however many seconds there are.
    assert.ok(visits <= 2 * statements.length, `${visits} visits of ${statements.length} rows`);
    const asking = statements.flatMap(({ statement: { type }, from, to }, number) =>
      type === "relation" || type === "goal" ? [{ number, start: seconds[from]!, end: seconds[to]! }] : []);
    assert.deepEqual(rows.map(({ second }) => second),
      [...new Set(asking.flatMap(({ start, end }) => [start, end]))].sort((a, b) => a - b));
    for (const { second, held, active, statements: ends } of rows) {
      const within = asking.filter(({ start, end }) => start <= second && second <= end);
      assert.deepEqual(held, within.map(({ number }) => number));
      assert.deepEqual(active, held);
      assert.deepEqual(ends, within.filter(({ start, end }) => start === second || end === second).map(({ number }) => number));
    }
  });

  test("a finite walk keeps each swing, its closing step and its stand", () => {
    // Four steps set off every 0.55 s from 0.35 s on, and both feet bear for 22 percent of each.
    const [lead, period, both, steps] = [0.35, 0.55, 0.22, 4];
    const swing = (1 - both) * period;
    const off = Array.from({ length: steps }, (_, i) => lead + i * period);
    const foot = (i: number): string => (i % 2 ? "right" : "left");
    const timed = timeStaging({
      ...TRIAL_SETTING, id: "walk", end: atMoment("stand"), bodies: [block("left"), block("right")],
      statements: [
        momentAt("begin", 0), momentAt("stand", 2.729),
        ...off.flatMap((second, i) => [
          momentAt(`off${i}`, second), momentAt(`mid${i}`, second + swing / 2), momentAt(`land${i}`, second + swing),
        ]),
        stay("left-first", "left", "begin", "off0"), stay("right-first", "right", "begin", "off1"),
        ...off.flatMap((_, i) => [
          wish(`pass${i}`, foot(i), `mid${i}`),
          stay(`bear${i}`, foot(i), `land${i}`, i + 2 < steps ? `off${i + 2}` : "stand"),
        ]),
      ],
    });
    const { rows } = prepareTargetTimes(timed);
    const names = (numbers: readonly number[]) =>
      numbers.map((number) => timed.staging.statements[number]!.address.path.at(-1)).sort();
    const at = (second: number) => rows.find((row) => Math.abs(row.second - second) < 1e-9)!;
    // Every begin, passing and landing has its own second, with the begin and the stand of the whole.
    assert.equal(rows.length, 3 * steps + 2);
    for (const [i, second] of off.entries()) {
      const standing = i === 0 ? "right-first" : `bear${i - 1}`;
      assert.deepEqual(names(at(second).held), [i < 2 ? `${foot(i)}-first` : `bear${i - 2}`, standing].sort());
      assert.deepEqual(names(at(second + swing / 2).held), [`pass${i}`, standing].sort());
      assert.deepEqual(names(at(second + swing).held), [`bear${i}`, standing].sort());
    }
    // The last landing closes the walk at 0.35 + 3 * 0.55 + 0.78 * 0.55 s, and both feet stand to its end.
    assert.deepEqual(names(at(2.429).statements), ["bear3"]);
    assert.deepEqual(names(at(2.729).held), ["bear2", "bear3"]);
  });

  test.each([6, 12])("%i steps read one sweep and find what each finds with its own", (count) => {
    const ids = Array.from({ length: count }, (_, i) => `b${i}`);
    const timed = timeStaging({
      ...TRIAL_SETTING, id: "steps", end: atMoment("end"), bodies: ids.map(block),
      statements: [
        momentAt("begin", 0), momentAt("middle", 1), momentAt("end", 2),
        ...ids.map((id) => wish("wish-" + id, id, "middle")),
      ],
    });
    assert.equal(timed.steps.length, count);
    let visits = 0;
    const watched = watch(timed, () => { ++visits; });
    const alone = timed.steps.map((_, step) => findTargets(watched, step));
    const separate = visits;
    visits = 0;
    const times = prepareTargetTimes(watched);
    assert.deepEqual(timed.steps.map((_, step) => findTargets(watched, step, times)), alone);
    assert.ok(alone.every((targets) => targets.length === 1 && targets[0]!.second === 1));
    // Each step but one spares the visit of every row that its own sweep would make.
    assert.ok(separate - visits >= (count - 1) * timed.staging.statements.length, `${visits} instead of ${separate}`);
  });
});
