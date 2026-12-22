import type { IAutoMovieMotionHumanLayer, IAutoMoviePerformanceReader as Reader } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { ILayerSpan } from "./ILayerSpan";
import { prepareLayerSpans } from "./prepareLayerSpans";

const eyes: IAutoMovieMotionHumanLayer = { type: "eyes", blinkRate: 15 };

function action(performer: string, name: string, entry: number): Reader.IAction {
  return {
    performer, action: name, program: name, role: null, overlay: null,
    occurrence: { root: name, path: [name], iterations: [] },
    entry, entryBase: "standing", exitBase: "standing", defaults: [], variations: [],
    interval: { start: entry, end: entry + 2 }, decisive: entry + 1, requested: undefined,
    instants: [{ name: "touch", filmSecond: entry + 0.5 }, { name: "touch", filmSecond: entry + 1.5 }], events: [],
  };
}

const timing = {
  interval: { start: 0, end: 20 },
  actions: [action("a", "wave", 2), action("b", "wave", 6), action("b", "nod", 8), action("c", "bow", 1), action("d", "bow", 3)],
  cues: [{ track: "song", event: "bar", index: 0, filmSecond: 4 }, { track: "song", event: "bar", index: 1, filmSecond: 12 }],
};

function place(layers: readonly IAutoMovieMotionHumanLayer.IInput[]): readonly ILayerSpan[] {
  const spans = prepareLayerSpans("a", layers, timing);
  if (!spans.success) assert.fail(JSON.stringify(spans.errors));
  return spans.value;
}

function window(span: ILayerSpan | undefined): readonly [number, number] {
  return [span!.start, span!.end];
}

function refused(layers: readonly IAutoMovieMotionHumanLayer.IInput[]): string {
  const spans = prepareLayerSpans("a", layers, timing);
  if (spans.success) assert.fail("The window was admitted.");
  return spans.errors[0]!.kind;
}

describe("prepareLayerSpans", () => {
  test("a layer given alone or for the whole film runs over the whole film", () => {
    for (const input of [eyes, { type: "wholeFilm", layer: eyes } as const])
      assert.deepEqual(place([input]), [{ index: 0, layer: eyes, start: 0, end: 20, fade: 0, onsets: [] }]);
  });

  test("a display starts at an instant of an action or of an earlier layer", () => {
    const laugh = { name: "laugh", duration: 1, amplitude: 1, pulses: [] };
    const [, laughs] = place([
      { type: "scheduled", layer: eyes, fade: 0.5, start: 5, end: 9, anchor: "watch" },
      { type: "scheduled", fade: 1, end: 18, layer: { type: "affect", displays: [
        { ...laugh, time: 3 }, { ...laugh, time: { of: "watch", event: "full" } }, { ...laugh, time: { of: "wave", offset: 0.25 } },
      ] } },
    ]);
    assert.deepEqual(window(laughs), [0, 18]);
    assert.deepEqual(laughs!.onsets, [3, 5.5, 3.25]);
    assert.equal(refused([{ type: "affect", displays: [{ ...laugh, time: { of: "jump" } }] }]), "reference");
  });

  test("a window reads film seconds, actions, cues and the anchors of earlier layers", () => {
    const [first, second, third, open] = place([
      { type: "scheduled", layer: eyes, fade: 0.5, anchor: "watch",
        start: { of: "wave", event: "touch", index: 1 }, end: { type: "reference", of: "song", event: "bar", index: 1 } },
      { type: "scheduled", layer: eyes, fade: 0, start: { of: "watch", event: "offset" }, end: 15 },
      // The other performer's action is named by its decisive instant.
      { type: "scheduled", layer: eyes, fade: 0, start: { of: "nod", offset: -1 }, end: { type: "film", time: 9.5 } },
      { type: "scheduled", layer: eyes, fade: 1 },
    ]);
    assert.deepEqual(window(first), [3.5, 12]);
    assert.deepEqual(window(second), [11.5, 15]);
    assert.deepEqual(window(third), [8, 9.5]);
    assert.deepEqual(window(open), [0, 20]);
  });

  test("refuses a name that is absent or shared, a crossed window and a taken anchor", () => {
    assert.equal(refused([{ type: "scheduled", layer: eyes, fade: 0, start: { of: "jump" } }]), "reference");
    assert.equal(refused([{ type: "scheduled", layer: eyes, fade: 0, start: { of: "bow" } }]), "reference");
    assert.equal(refused([{ type: "scheduled", layer: eyes, fade: 0, start: 5, end: 5 }]), "timing");
    assert.equal(refused([{ type: "scheduled", layer: eyes, fade: 2, start: 5, end: 8 }]), "timing");
    assert.equal(refused([{ type: "scheduled", layer: eyes, fade: 0, anchor: "wave" }]), "duplicate");
  });
});
