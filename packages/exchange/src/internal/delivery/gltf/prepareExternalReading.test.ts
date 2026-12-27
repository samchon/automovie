import assert from "node:assert/strict";
import { test } from "vitest";

import { prepareExternalReading } from "./prepareExternalReading";

test("an unrelated asset leaves a reading intact and a new relative image supersedes the fallback", () => {
  const bytes = new TextEncoder().encode(JSON.stringify({
    asset: { version: "2.0" }, nodes: [], images: [{ uri: "coat.png" }],
  }));
  const resources = new Map<string, Uint8Array<ArrayBuffer> | null>();
  const read = prepareExternalReading(bytes, resources);
  const absent = read("cast/");
  assert.ok(typeof absent !== "string");
  assert.equal(absent.images.size, 0);
  resources.set("other.bin", Uint8Array.of(2));
  assert.equal(read("cast/"), absent);
  resources.set("coat.png", Uint8Array.of(3));
  const direct = read("cast/");
  assert.ok(typeof direct !== "string");
  assert.deepEqual(direct.images.get("__ext_img_0")?.bytes, Uint8Array.of(3));
  resources.set("cast/coat.png", Uint8Array.of(4));
  const relative = read("cast/");
  assert.ok(typeof relative !== "string");
  assert.deepEqual(relative.images.get("__ext_img_0")?.bytes, Uint8Array.of(4));
  resources.set("coat.png", null);
  assert.equal(read("cast/"), relative);
});
