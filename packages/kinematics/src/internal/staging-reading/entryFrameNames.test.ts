import assert from "node:assert/strict";
import { test } from "vitest";

import { HORSE_TROTS_STAGING } from "../test/HORSE_TROTS_STAGING";
import { acceptStaged } from "../test/acceptStaged";
import { readStaged } from "../test/readStaged";
import { createReading } from "./createReading";
import { entryFrameNames } from "./entryFrameNames";
import { listStatements } from "./listStatements";
import { resolveBodyFrame } from "./resolveBodyFrame";

function open() {
  const { bodies } = acceptStaged(readStaged(HORSE_TROTS_STAGING));
  const reading = createReading("names", HORSE_TROTS_STAGING,
    Object.fromEntries(bodies.map(({ id, rig }) => [id, rig])),
    { groups: () => null, ran: () => null, needed: () => null });
  listStatements(reading, reading.staging.statements, ["statements"]);
  return reading;
}

test("a repeated body frame reads the layout once and refusals keep their own places", () => {
  let layouts = 0;
  const reading = open();
  const resolve = (index: number, frame: string) => {
    const names = entryFrameNames(reading, reading.numbered[index]!);
    return resolveBodyFrame({
      ...names,
      layoutOf: (body) => {
        ++layouts;
        return names.layoutOf(body);
      },
    }, reading.report, [index], { type: "body", body: "horse", frame });
  };
  const first = resolve(0, "croup");
  assert.ok(first);
  for (const index of reading.numbered.keys()) assert.equal(resolve(index, "croup"), first);
  assert.equal(layouts, 1);
  assert.equal(resolve(1, "absent"), null);
  assert.equal(resolve(2, "absent"), null);
  assert.equal(layouts, 3);
  assert.deepEqual(reading.report.errors.map(({ segments }) => segments), [[1, "frame"], [2, "frame"]]);
  const other = open();
  const next = resolveBodyFrame(entryFrameNames(other, other.numbered[0]!), other.report, [],
    { type: "body", body: "horse", frame: "croup" });
  assert.deepEqual(next, first);
  assert.notEqual(next, first);
});

test("one holder index covers the numbered children of all passes in order", () => {
  const reading = open();
  const expected = reading.numbered.filter(({ address }) => address.path[0] === "trot").map(({ number }) => number);
  assert.ok(expected.length > 5);
  let visits = 0;
  const entries = new Proxy(reading.entries, {
    get(target, key, receiver) {
      if (typeof key === "string" && /^\d+$/u.test(key)) ++visits;
      return Reflect.get(target, key, receiver);
    },
  });
  const indexed = { ...reading, entries };
  const names = entryFrameNames(indexed, reading.numbered[0]!);
  for (let i = 0; i < 32; ++i) assert.deepEqual(names.statementsOf(["trot"], []), expected);
  assert.equal(visits, entries.length);
  listStatements(indexed, [{
    type: "group", id: "others", statements: [{ type: "instant", id: "more" }],
  }], ["statements"]);
  assert.deepEqual(names.statementsOf(["others"], []), [indexed.numbered.length - 1]);
  assert.deepEqual(names.statementsOf(["trot"], []), expected);
});
