import assert from "node:assert/strict";
import { test } from "vitest";

import { prepareExternalReading } from "./prepareExternalReading";

test("an unrelated asset leaves a reading intact, reuses the single primary parse, and updates when a relative image arrives", () => {
  const rawBytes: Uint8Array<ArrayBuffer> = new TextEncoder().encode(
    JSON.stringify({
      asset: { version: "2.0" },
      nodes: [],
      images: [
        { uri: "coat.png" },
        { uri: "data:image/png;base64,!!!invalid!!!" },
      ],
    }),
  ) as Uint8Array<ArrayBuffer>;
  const resources = new Map<string, Uint8Array<ArrayBuffer> | null>();
  const prepared = prepareExternalReading(rawBytes, resources);
  assert.deepEqual(prepared.uris, ["coat.png"]);

  const absent = prepared.read("cast/");
  assert.ok(typeof absent !== "string");
  assert.equal(absent.images.size, 0);
  // Inline image finding is reported once by admitImages, never duplicated by decodeImages.
  assert.equal(
    absent.findings.filter(({ path }): boolean => path === "images[1].uri").length,
    1,
    JSON.stringify(absent.findings),
  );

  resources.set("other.bin", Uint8Array.of(2));
  assert.equal(prepared.read("cast/"), absent);

  resources.set("coat.png", Uint8Array.of(3));
  const direct = prepared.read("cast/");
  assert.ok(typeof direct !== "string");
  assert.deepEqual(direct.images.get("__ext_img_0")?.bytes, Uint8Array.of(3));

  resources.set("cast/coat.png", Uint8Array.of(4));
  const relative = prepared.read("cast/");
  assert.ok(typeof relative !== "string");
  assert.deepEqual(relative.images.get("__ext_img_0")?.bytes, Uint8Array.of(4));

  resources.set("coat.png", null);
  assert.equal(prepared.read("cast/"), relative);
});
