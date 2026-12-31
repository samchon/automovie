import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { UNSTATED } from "../../../internal/statement/UNSTATED";
import { onPart } from "../../../internal/statement/onPart";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { compileActs } from "../../../internal/test/staging/compileActs";
import { countRows } from "../../../internal/test/staging/countRows";
import { placeBox } from "../../../internal/test/staging/placeBox";
import { secondsOf } from "../../../internal/test/staging/secondsOf";
import { AutoMovieMotionHandling } from "../../../templates/interaction/handling/AutoMovieMotionHandling";
import { voiceOf } from "./voiceOf";

describe("Written note times", () => {
  for (const size of [8, 16]) {
    test(`read ${size} notes once and keep the stated starts exactly`, () => {
      const notes = Array.from({ length: size }, (_, i) => [onPart("key", "top"), i * 0.1, 0.03] as const);
      const counted = countRows(notes);
      const voice = voiceOf("notes", onPart("pad", "bottom"), notes);
      const play = AutoMovieMotionHandling.play({ id: "plays", from: STAGE_START, voices: [voice], supports: [], stance: UNSTATED });
      const when = secondsOf(play, "way/notes");
      assert.deepEqual([counted(), when(`contact${size - 1}`)], [size, (size - 1) * 0.1]);
      for (let i = 0; i < size; ++i) {
        assert.equal(when(`contact${i}`), i * 0.1);
        assert.deepEqual(voice.sites[i]!.when, { type: "instant", id: "@Contact/begin", offset: i * 0.1 });
      }
      assert.equal(counted(), size);
    });
  }

  test("overlapping notes on one pad conflict at the authored second", () => {
    const key = onPart("key", "top");
    const voice = voiceOf("notes", onPart("pad", "bottom"), [[key, 0.1, 0.2], [key, 0.2, 0.1]], { clear: 0 });
    const play = AutoMovieMotionHandling.play({ id: "plays", from: STAGE_START, voices: [voice], supports: [], stance: UNSTATED });
    const bodies = ["key", "pad"].map((id, i) => placeBox({ id, half: { x: 0.1, y: 0.1, z: 0.1 }, mass: null, at: { x: 0, y: i * 0.2, z: 0 } }));
    const result = compileActs({ bodies, statements: [play], seconds: 1 });
    assert.ok(!result.success);
    assert.ok(result.errors.some(({ reason, path }) => /contact1/.test(reason + path)), JSON.stringify(result.errors));
  });
});
