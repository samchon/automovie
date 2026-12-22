import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IAutoMovieMotionHumanHandShape } from "@automovie/interface";

import { galleryGestureStroke } from "./galleryGestureStroke";

const EMBLEMS: readonly IAutoMovieMotionHumanHandShape.Emblem[] = [
  "thumbUp",
  "ok",
  "victory",
  "crossed",
  "count1",
  "count2",
  "count3",
  "count4",
  "count5",
  "snap",
  "quotes",
];

describe("galleryGestureStroke", () => {
  test("authors distinct per-digit handSequence postures for every emblem without coarse shape fallback", () => {
    const signatures = new Set<string>();
    for (const shape of EMBLEMS) {
      const stroke = galleryGestureStroke({ kind: "stopPalm", shape });
      const sequences = stroke.operations.filter((op) => op.type === "handSequence");
      assert.equal(sequences.length, 1, `${shape} produces one handSequence`);
      assert.equal(
        stroke.operations.some((op) => op.type === "handShape"),
        false,
        `${shape} does not fall back to coarse handShape`,
      );
      signatures.add(JSON.stringify(sequences[0]!.props.keys));
    }
    assert.equal(signatures.size, EMBLEMS.length, "all 11 emblems have distinct digit configurations");
  });

  test("applies emblem handSequence to both hands for two-handed gestures", () => {
    const stroke = galleryGestureStroke({ kind: "cheer", shape: "quotes" });
    const sequences = stroke.operations.filter((op) => op.type === "handSequence");
    assert.deepEqual(
      sequences.map((op) => op.props.side),
      ["left", "right"],
    );
  });
});
