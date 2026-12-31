import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { test } from "vitest";

import { countArrayElements } from "../internal/test/countArrayElements";
import { makeRng } from "../internal/test/engine/makeRng";
import { AutoMovieGeometryTextDigest } from "./AutoMovieGeometryTextDigest";

test("digests texts of every scalar width and length as the host does", (): void => {
  const draw: () => number = makeRng(7783);
  const letters: readonly string[] = ["a", "\u0000", "\u00e9", "\u20ac", "\ufffd", "\ud83d\ude00", "\ud800", "\udc00"];
  for (let length: number = 0; length < 200; ++length) {
    const text: string = Array.from({ length }, (): string => letters[Math.floor(draw() * letters.length)]!).join("");
    assert.equal(
      AutoMovieGeometryTextDigest.sha256(text),
      `sha256:${createHash("sha256").update(text, "utf8").digest("hex")}`,
      `${length} letters`,
    );
  }
});

test("takes the words of one block and one state whatever the length of the text", (): void => {
  for (const length of [6400, 12800]) {
    const text: string = "m".repeat(length);
    assert.ok(countArrayElements((): void => void AutoMovieGeometryTextDigest.sha256(text)) <= 64 + 8);
    // A digest that pads a copy of its message takes sixteen words for each block.
    const copied: number = countArrayElements((): void => void new Int32Array(16 * Math.ceil((length + 9) / 64)));
    assert.ok(copied > 64 + 8);
  }
});
