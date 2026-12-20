import { nclose } from "@automovie/config";
import type { IAutoMovieMotionActionCue, IAutoMoviePerformanceReader as Reader } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { prepareCueTracks } from "./prepareCueTracks";
import { resolveInstant } from "./resolveInstant";

test("cue ordinals use film time and line marks survive unrelated dialogue", () => {
  const result: ReturnType<typeof prepareCueTracks> = prepareCueTracks({
    band: { type: "beats", beats: { count: 6, bpm: 120 } },
    order: { type: "orders", orders: [{ word: "turn", time: 2, caution: 0.25 }] },
    speech: { type: "dialogue", lines: [
      { id: "closing", start: 2, end: 3, accents: [2.5], marks: [{ name: "go", time: 2.25 }] },
      { id: "opening", start: 0, end: 1, accents: [0.5] },
    ] },
  });
  assert.ok(result.success);
  const data: Pick<Reader, "actions" | "interactions" | "cues"> = { cues: result.value, actions: [], interactions: [] };
  function at(track: string, event: string, index: number = 0): number | null {
    return resolveInstant(data, { type: "cue", track, event, index });
  }
  assert.ok(nclose(at("band", "downbeat", 1)!, 2, 0));
  assert.ok(nclose(at("order", "turnCaution")!, 1.75, 0));
  assert.ok(nclose(at("speech", "closing/mark/go")!, 2.25, 0));
  assert.ok(nclose(at("speech", "accent")!, 0.5, 0));
  assert.equal(at("speech", "accent", 2), null);
});

test("a nested repeat requires both ordinals and resolves them outside in", () => {
  function action(a: number, b: number, time: number): Reader.IAction {
    return {
      performer: "actor", action: "tap", program: "drum", role: null, overlay: null,
      occurrence: { root: "drum", path: ["bar", "repeat", "strike"], iterations: [a, b] },
      entry: time, entryBase: null, exitBase: null, defaults: [], variations: [],
      interval: { start: time, end: time + 1 }, decisive: time, requested: undefined,
      instants: [{ name: "beat", filmSecond: time }], events: [],
    };
  }
  const cue: IAutoMovieMotionActionCue = {
    type: "instant", performer: "actor", anchor: "tap", calls: ["bar", "repeat"],
    name: "beat", iterations: ["last", "first"], offset: 0.25,
  };
  const data: Pick<Reader, "actions" | "interactions" | "cues"> = {
    actions: [action(0, 0, 0), action(0, 1, 1), action(1, 0, 2)], interactions: [], cues: [],
  };
  assert.ok(nclose(resolveInstant(data, cue)!, 2.25, 0));
  assert.equal(resolveInstant(data, { ...cue, iterations: [] }), null);
  const duplicate = action(1, 0, 2);
  const unnamed = { ...cue, name: null };
  assert.equal(resolveInstant({ ...data, actions: [{ ...duplicate, decisive: 2.5 }] }, unnamed), 2.75);
  assert.equal(resolveInstant({ ...data, actions: [{ ...duplicate, decisive: null }] }, unnamed), 2.25);
  assert.equal(resolveInstant(data, { ...cue, name: "decisive" }), null);
  assert.equal(resolveInstant({ ...data, actions: [{ ...duplicate,
    instants: [...duplicate.instants, ...duplicate.instants] }] }, cue), null);
  assert.equal(resolveInstant(data, { ...cue, iterations: [1, 1] }), null);
  assert.equal(resolveInstant({ ...data, actions: [...data.actions, action(1, 0, 3)] }, cue), null);
});
