import LZString from "lz-string";
import assert from "node:assert/strict";
import { test } from "vitest";

import { PlaygroundAddress } from "./PlaygroundAddress";
import type { IPlaygroundStaging } from "./structures/IPlaygroundStaging";

const COMPOSITION: IPlaygroundStaging = {
  performers: [{ subject: "ana", body: "f1", x: 0, z: 1, yaw: 90 }],
  objects: [],
  acts: [{ id: "sits", name: "AutoMovieMotionSeat.sit", bodies: ["ana"], props: { body: "ana" } }],
  seconds: 2,
};

/** A fragment that holds any JSON value. */
function saved(value: unknown): string {
  return `#c=${LZString.compressToEncodedURIComponent(JSON.stringify(value))}`;
}

test("an address gives back what it was written from, and one without a composition gives none", () => {
  const hash: string = PlaygroundAddress.encode(COMPOSITION);
  for (const one of [hash, hash.slice(1)]) assert.deepEqual(PlaygroundAddress.decode(one), { success: true, value: COMPOSITION });
  for (const one of ["", "#", "#view=front", "#c="]) assert.deepEqual(PlaygroundAddress.decode(one), { success: true, value: null }, one);
});

test("what cannot be read is left out with its place, and another version is named", () => {
  const read = PlaygroundAddress.decode(saved({ version: PlaygroundAddress.VERSION, ...COMPOSITION, acts: [...COMPOSITION.acts, { id: "alone" }] }));
  assert.ok(!read.success);
  assert.deepEqual(read.value, COMPOSITION);
  assert.deepEqual(read.errors.map(({ path }) => path), ["acts[1]"]);
  const old = PlaygroundAddress.decode(saved({ version: 3, performers: [] }));
  assert.ok(!old.success && old.value === null);
  assert.deepEqual(old.errors.map(({ path }) => path), ["version"]);
});
