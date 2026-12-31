import assert from "node:assert/strict";
import { test } from "vitest";

import { createJobTrial } from "../job/createJobTrial";
import type { IBasis } from "./IBasis";
import type { IEdge } from "./IEdge";
import type { IInputEdge } from "./IInputEdge";
import type { IRead } from "./IRead";
import type { IRecord } from "./IRecord";
import type { IRecordEdge } from "./IRecordEdge";
import { collectInputs } from "./collectInputs";

const input = (id: string | undefined, root: string = "base"): IInputEdge => ({
  type: "input",
  collection: "5:model",
  root,
  id,
  path: [],
  mode: id === undefined ? "index" : "value",
  digest: "seen",
  inner: [],
  field: undefined,
});

const record = (...edges: readonly IEdge[]): IRecord => ({ edges, version: "", serial: 1 }) as unknown as IRecord;

/** Reads a record, with a declaration of that root laid over its reads when one is named. */
const link = (to: IRecord, laid?: string): IRecordEdge => ({
  type: "record",
  record: to,
  version: "",
  serial: 1,
  inner: (laid === undefined ? [] : [{ key: laid }]) as unknown as IRecordEdge["inner"],
});

const idsOf = (reads: readonly IRead[] | null): readonly (string | undefined)[] | null =>
  reads && reads.map(({ id }) => id);

test.each([4, 8])("archive walks charge %i shared edges and their bases only when built", (count) => {
  const base = record(input("shared"));
  const parent = record(...Array.from({ length: count }, () => link(base)));
  const known = new Map<IRecord, IBasis>();
  // The parent and shared child have n + 1 edges and two stack removals.
  // Reading the bases emits one distinct input. Only a cold walk builds the bases.
  for (const expected of [2 * (count + 1) + 3, count + 4]) {
    const trial = createJobTrial({ dependencies: expected - 1 });
    assert.deepEqual(idsOf(collectInputs(parent, known, trial)), ["shared"]);
    assert.equal(trial.usage().spent.dependencies, expected);
    assert.equal(trial.usage().exceeded, "dependencies");
  }
  ++base.serial;
  assert.equal(collectInputs(parent, new Map()), null);
});

test.each([8, 16])("equal sets of hidden roots visit each of %i dependencies once", (n) => {
  const known = new Map<IRecord, IBasis>();
  let visits = 0;
  const get = known.get.bind(known);
  known.get = (key) => {
    ++visits;
    return get(key);
  };
  let last = record(input("hidden", "a"), input("other", "b"), input("visible"));
  for (let i = 1; i < n; ++i) last = record(link(last));
  const calls = record(...Array.from({ length: n }, () => link(last, "a")));
  assert.deepEqual(idsOf(collectInputs(calls, known)), ["other", "visible"]);
  const count = visits;
  const different = record(link(last, "a"), link(last, "b"));
  assert.deepEqual(idsOf(collectInputs(different, known)), ["other", "visible", "hidden"]);
  assert.equal(count, n + 1);
});

test.each([128, 256])("a chain of %i additions keeps only direct reads at each level", (length) => {
  const known: Map<IRecord, IBasis> = new Map();
  let last = record(input("0"));
  for (let i = 1; i < length; ++i) last = record(link(last), input(String(i)));
  assert.deepEqual(idsOf(collectInputs(last, known)), Array.from({ length }, (_, i) => String(i)));
  const retained = [...known.values()].reduce((sum, one) => sum + one.reads.size, 0);
  assert.ok(retained <= 2 * length, String(retained));
});

test("a deep chain can be archived without consuming a call frame per dependency", () => {
  let last = record(input("bottom"));
  for (let i = 0; i < 12000; ++i) last = record(link(last));
  assert.deepEqual(idsOf(collectInputs(last, new Map())), ["bottom"]);
});

test("answers that share what they rest on walk below it once", (): void => {
  for (const length of [5, 10]) {
    let looks: number = 0;
    const counted = <Edge extends IEdge>(edge: Edge): Edge => {
      const { inner } = edge;
      return Object.defineProperty({ ...edge }, "inner", {
        get: (): Edge["inner"] => {
          ++looks;
          return inner;
        },
      });
    };
    let shared: IRecord = record(counted(input("deep")));
    for (let i: number = 1; i < length; ++i) shared = record(counted(link(shared)));
    const asked: readonly IRecord[] = [
      record(counted(link(shared))),
      record(counted(link(shared)), counted(input("own"))),
    ];
    const expected = [["deep"], ["deep", "own"]];

    const known: Map<IRecord, IBasis> = new Map();
    assert.deepEqual(asked.map((one) => idsOf(collectInputs(one, known))), expected);
    assert.equal(looks, length + 3);
    // Asked again over the same declarations, nothing is walked.
    assert.deepEqual(asked.map((one) => idsOf(collectInputs(one, known))), expected);
    assert.equal(looks, length + 3);

    // Without what the first one found, the shared part is walked for each.
    looks = 0;
    assert.deepEqual(asked.map((one) => idsOf(collectInputs(one, new Map()))), expected);
    assert.equal(looks, 2 * length + 3);
  }
});

test("a record that ran again is walked again", (): void => {
  const below: IRecord = record(input("before"));
  const known: Map<IRecord, IBasis> = new Map();
  assert.deepEqual(idsOf(collectInputs(below, known)), ["before"]);
  below.edges = [input("after")];
  assert.deepEqual(idsOf(collectInputs(below, known)), ["after"]);
});

test("a read under a declaration of the reader is left out there and listed where it is free", (): void => {
  const below: IRecord = record(input("a", "inline"), input("b"));
  const known: Map<IRecord, IBasis> = new Map();
  assert.deepEqual(idsOf(collectInputs(record(link(below, "inline")), known)), ["b"]);
  // The order in which the two ways are met decides nothing.
  for (const edges of [
    [link(below, "inline"), link(below)],
    [link(below), link(below, "inline")],
  ])
    assert.deepEqual([...idsOf(collectInputs(record(...edges), known))!].sort(), ["a", "b"]);
});

test("a list of ids under a declaration of the reader cannot be told, and without one it can", (): void => {
  const list: IRecord = record(input(undefined));
  const known: Map<IRecord, IBasis> = new Map();
  const hidden: IRecord = record(link(list, "inline"));
  assert.equal(collectInputs(hidden, known), null);
  assert.equal(collectInputs(record(link(hidden)), known), null);
  assert.deepEqual(idsOf(collectInputs(record(link(list)), known)), [undefined]);
});
