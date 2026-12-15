import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { AutoMovieArchetypeEquineExpressionCue } from "../../animals/equine/AutoMovieArchetypeEquineExpressionCue";
import type { AutoMovieArchetypeEquineStanceCue } from "../../animals/equine/AutoMovieArchetypeEquineStanceCue";
import { expandEquineComfortArchetype } from "./expandEquineComfortArchetype";

describe("expandEquineComfortArchetype", (): void => {
  function expand(act: Parameters<typeof expandEquineComfortArchetype>[0]): {
    rows: AutoMovieArchetypeEquineStanceCue.Cue[];
    cues: AutoMovieArchetypeEquineExpressionCue.Cue[];
  } {
    const rows: AutoMovieArchetypeEquineStanceCue.Cue[] = [];
    const cues: AutoMovieArchetypeEquineExpressionCue.Cue[] = [];
    expandEquineComfortArchetype(act, rows, cues);
    return { rows, cues };
  }

  test("splits a stance act's window into entry, hold and exit shares", (): void => {
    assert.deepEqual(expand({ kind: "rest", side: "left", from: 2, seconds: 10 }).rows, [
      { kind: "rest", side: "left", from: 2, entry: 1.5, hold: 7, exit: 1.5 },
    ]);
    assert.deepEqual(expand({ kind: "paw", side: "right", strokes: 3, from: 0, seconds: 5 }).rows, [
      { kind: "paw", side: "right", strokes: 3, from: 0, entry: 1, hold: 3, exit: 1 },
    ]);
    assert.deepEqual(expand({ kind: "cowKick", side: "left", from: 1, seconds: 2 }).rows, [
      { kind: "cowKick", side: "left", from: 1, entry: 0.8, hold: 0.4, exit: 0.8 },
    ]);
    const stamp = expand({ kind: "stamp", limb: "rightFore", from: 0, seconds: 2 });
    assert.equal(stamp.rows.length, 1);
    assert.equal(stamp.cues.length, 0);
  });

  test("leads a body shake with the neck's, the stance shaking a fifth later", (): void => {
    const { rows, cues } = expand({ kind: "shake", from: 4, seconds: 10 });
    // The neck's ease is capped at a quarter of its window: min(1.5, 6 / 4).
    assert.deepEqual(cues, [{ kind: "shake", from: 4, to: 10, ease: 1.5 }]);
    assert.deepEqual(rows, [{ kind: "shake", from: 6, entry: 0.5, hold: 6.5, exit: 1 }]);
  });

  test("droops the head, both ears and the lip in a doze, each ease capped by the window", (): void => {
    const { rows, cues } = expand({ kind: "doze", from: 0, seconds: 4 });
    assert.equal(rows.length, 0);
    assert.deepEqual(cues, [
      { kind: "carriage", carriage: "doze", from: 0, to: 4, ease: 1 },
      { kind: "ear", side: "left", carriage: "droop", from: 0, to: 4, ease: 1 },
      { kind: "ear", side: "right", carriage: "droop", from: 0, to: 4, ease: 1 },
      { kind: "lip", action: "slack", from: 0, to: 4, ease: 1 },
    ]);
  });

  test("curls the lip and opens the jaw inside the carriage's window", (): void => {
    assert.deepEqual(expand({ kind: "flehmen", from: 0, seconds: 10 }).cues, [
      { kind: "carriage", carriage: "flehmen", from: 0, to: 10, ease: 0.6 },
      { kind: "lip", action: "curl", from: 1, to: 9, ease: 0.5 },
    ]);
    assert.deepEqual(expand({ kind: "yawn", from: 0, seconds: 10 }).cues, [
      { kind: "carriage", carriage: "yawn", from: 0, to: 10, ease: 0.5 },
      { kind: "jaw", action: "yawn", from: 1, to: 9, ease: 0.5 },
    ]);
  });

  test("swishes or raises the tail, marks a twitch at its onset, and camps out to urinate", (): void => {
    assert.deepEqual(expand({ kind: "swish", from: 0, seconds: 4 }).cues, [{ kind: "tail", carriage: "swish", from: 0, to: 4, ease: 0.3 }]);
    assert.deepEqual(expand({ kind: "twitch", region: "flank", from: 3, seconds: 1 }).cues, [{ kind: "twitch", region: "flank", at: 3 }]);
    assert.deepEqual(expand({ kind: "defecate", from: 0, seconds: 4 }).cues, [{ kind: "tail", carriage: "raised", from: 0, to: 4, ease: 0.5 }]);
    const urinate = expand({ kind: "urinate", from: 0, seconds: 10 });
    assert.deepEqual(urinate.rows, [{ kind: "camp", from: 0, entry: 2.5, hold: 5, exit: 2.5 }]);
    assert.deepEqual(urinate.cues, [{ kind: "tail", carriage: "raised", from: 2, to: 8, ease: 1 }]);
  });
});
