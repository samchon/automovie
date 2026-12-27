import assert from "node:assert/strict";
import { test } from "vitest";

import { indexArchetypeReaders } from "./indexArchetypeReaders";

test("finds whole names and called members in one reading of each text", (): void => {
  let read: number = 0;
  const texts: Map<string, string> = new Map([
    ["call", "Lamp.create({}); Lamp.create({});"],
    ["type", "const lamp: Lamp = given;"],
    ["other", "Lamp.part(); Lamp.createAll();"],
    ["longer", "FloorLamp.create(); Lamps.create(); Lamp_.create();"],
    ["nested", "Kits.Lamp.create();"],
    ["split", "Lamp .create(); Lamp. create();"],
  ]);
  const paths = indexArchetypeReaders(
    new (class extends Map<string, string> {
      public override *[Symbol.iterator](): MapIterator<[string, string]> {
        for (const entry of texts) {
          ++read;
          yield entry;
        }
      }
    })(),
    new Set(["Lamp", "Kits", "Vase"]),
  );

  assert.deepEqual(paths("Lamp", "create"), ["call", "nested"]);
  assert.deepEqual(paths("Lamp", "part"), ["other"]);
  assert.deepEqual(paths("Lamp", null), [
    "call",
    "type",
    "other",
    "nested",
    "split",
  ]);
  assert.deepEqual(paths("Kits", "Lamp"), ["nested"]);
  assert.deepEqual(paths("Vase", null), []);
  assert.equal(read, texts.size);
});
