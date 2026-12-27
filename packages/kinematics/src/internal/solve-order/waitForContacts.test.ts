import assert from "node:assert/strict";
import { test } from "vitest";

import type { IContactWait } from "./IContactWait";
import type { IPiece } from "./IPiece";
import { waitForContacts } from "./waitForContacts";

/** The pieces of three bodies: 0 goes to 1, which is cut at 2 s, and 2 stands behind the contact. */
const PIECES: readonly IPiece[] = [
  { body: 0, start: 0, end: 3, isFirst: true },
  { body: 1, start: 0, end: 2, isFirst: true },
  { body: 2, start: 0, end: 1, isFirst: true },
  { body: 2, start: 1, end: 5, isFirst: false },
  { body: 1, start: 2, end: 5, isFirst: false },
  { body: 0, start: 3, end: 5, isFirst: false },
];

const need = (waits: readonly IContactWait[], known: Readonly<Record<number, readonly number[]>> = {}): readonly (readonly number[])[] => {
  const needs: readonly Set<number>[] = PIECES.map((_, piece) => new Set(known[piece]));
  waitForContacts(PIECES, needs, waits);
  return needs.map((one) => [...one].sort((a, b) => a - b));
};

test("what goes to a contact waits for the piece of its target that holds the last arrival", (): void => {
  const goes = (to: number): IContactWait => ({ from: 1, to, goers: [{ reader: 0, body: 1 }], behind: [] });
  // Until 2 s the first piece of the target leads there, and behind it the second one.
  assert.deepEqual(need([goes(2)]), [[1], [], [], [], [], []]);
  assert.deepEqual(need([goes(3)]), [[4], [], [], [], [], []]);
  // Behind the end of everything the last piece stands for what comes, and both pieces of the goer wait.
  assert.deepEqual(need([goes(9)]), [[4], [], [], [], [], [4]]);
});

test("what stands behind a contact waits for the last piece of each body that goes there", (): void => {
  const contact: IContactWait = { from: 0, to: 4, goers: [{ reader: 0, body: 1 }], behind: [{ body: 2, second: 4 }] };
  assert.deepEqual(need([contact]), [[4], [], [], [5], [], [4]]);
  assert.deepEqual(need([{ ...contact, behind: [] }]), [[4], [], [], [], [], [4]]);
});

test("a wait that would close a ring is left out, also through others", (): void => {
  const goes: IContactWait = { from: 1, to: 2, goers: [{ reader: 0, body: 1 }], behind: [] };
  assert.deepEqual(need([goes], { 1: [2], 2: [0] }), [[], [2], [0], [], [], []]);
  assert.deepEqual(need([goes], { 1: [2] }), [[1], [2], [], [], [], []]);
});
