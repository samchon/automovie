import type { IAutoMovieResolvedPart } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { atMoment } from "../test/trial/atMoment";
import { createBlockRig } from "../test/trial/createBlockRig";
import { meetAt } from "../test/trial/meetAt";
import { momentAt } from "../test/trial/momentAt";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";
import { spanOf } from "../test/trial/spanOf";
import { timeStaging } from "../test/trial/timeStaging";
import { partLeaders } from "./partLeaders";

const [TABLE, TRAY, CUP, ARM, HAND, OTHER] = [0, 1, 2, 3, 4, 5];

/** A tray on a table, a cup on the tray, an arm at the cup, a hand on the arm, and a pair apart from them. */
const { staging } = timeStaging({
  ...TRIAL_SETTING, id: "chain", end: atMoment("end"),
  bodies: ["table", "tray", "cup", "arm", "hand", "other"].map((id) => placeBody(id, createBlockRig({ id, half: { x: 0.1, y: 0.1, z: 0.1 }, mass: 1, sites: [] }))),
  statements: [
    momentAt("begin", 0), momentAt("end", 1),
    ...([["table", "tray"], ["tray", "cup"], ["cup", "arm"], ["arm", "hand"], ["table", "other"]] as const)
      .map(([a, b]) => meetAt(`${a}-${b}`, spanOf(atMoment("begin"), atMoment("end")), onBody(a), onBody(b))),
  ],
});
const numberOf = (id: string): number => staging.statements.findIndex(({ statement }) => statement.id === id);
const [LIES, STANDS, HOLDS, GRIPS, APART] = ["table-tray", "tray-cup", "cup-arm", "arm-hand", "table-other"].map(numberOf) as [number, number, number, number, number];
const partOf = (statement: number, body: number, after: readonly number[] = []): IAutoMovieResolvedPart => ({
  statements: Int32Array.of(statement), unknowns: [{ body, root: true, coordinates: new Int32Array(0) }], after: Int32Array.from(after),
});

test("what a statement places whole moves what reads it, along the whole chain, and nothing else", (): void => {
  const carried = [{ body: TRAY, statement: LIES }, { body: CUP, statement: STANDS }];
  const parts = [partOf(APART, OTHER), partOf(HOLDS, ARM), partOf(GRIPS, HAND, [1])];
  assert.deepEqual(partLeaders(staging, parts, carried, [LIES]), [[], [LIES], [LIES]]);
  // The cup alone moves what is above it as well.
  assert.deepEqual(partLeaders(staging, parts, carried, [STANDS]), [[], [STANDS], [STANDS]]);
});

test("a part that answers a statement itself names no other one, and what comes before it stays", (): void => {
  const parts = [partOf(LIES, TRAY), partOf(HOLDS, ARM, [0]), partOf(GRIPS, HAND, [1]), partOf(APART, OTHER)];
  assert.deepEqual(partLeaders(staging, parts, [], [HOLDS]), [[], [HOLDS], [HOLDS], []]);
  assert.deepEqual(partLeaders(staging, parts, [], [LIES, HOLDS]), [[LIES], [HOLDS], [HOLDS], []]);
  assert.deepEqual(partLeaders(staging, parts, [], [TABLE - 1]), [[], [], [], []]);
});

test("indexes requested statements once instead of linearly rescanning them per part", (): void => {
  const parts = Array.from({ length: 60 }, (_, i) => partOf(i % 2 === 0 ? APART : HOLDS, i % 2 === 0 ? OTHER : ARM));
  const raw: number[] = Array.from({ length: 120 }, (_, i) => 1000 + i);
  raw[119] = HOLDS;
  let elementReads: number = 0;
  const statements = new Proxy(raw, {
    get(target, prop, receiver) {
      if (typeof prop === "string" && /^\d+$/.test(prop)) ++elementReads;
      return Reflect.get(target, prop, receiver);
    },
  });
  const result = partLeaders(staging, parts, [], statements);
  assert.equal(result.length, 60);
  assert.deepEqual(result[0], []);
  assert.deepEqual(result[1], [HOLDS]);
  // Positive control: per-part statements.includes() scanned ~60 * 120 = 7200 elements.
  // Indexing into a Set reads each requested statement exactly once (120 reads).
  assert.equal(elementReads, raw.length);
});
