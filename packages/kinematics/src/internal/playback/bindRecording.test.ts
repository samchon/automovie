import type {
  IAutoMovieCompilerMotion as Motion,
  IAutoMoviePerformanceReader as Reader,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { bindRecording } from "./bindRecording";

test("one schedule lookup serves every performer and preserves off-grid effects", () => {
  let probes: number = 0;
  const effects: Motion.IEffects[] = Array.from({ length: 64 }, (_, i: number) => ({
    get filmSecond(): number { ++probes; return i; },
    samples: [],
  }));
  const times: number[] = effects.map((row) => row.filmSecond);
  const origin = { x: 0, y: 0, z: 0 };
  const root = { position: origin, rotation: { ...origin, w: 1 } };
  const performers: Reader.ISubject[] = ["a", "b", "c"].map((id) => ({
    id, root, placement: null, frames: [], bones: null, motion: null, clinical: null, polygon: null,
    velocity: null, angularVelocity: null, bindings: [], surfaces: [], layers: [], coverage: null, limbs: [], travel: [],
  }));
  const tracks: Motion.ITrack[] = performers.map(({ id }, index) => ({
    performer: id, joint: "root",
    get filmSeconds(): number[] { ++probes; return times; },
    frames: times.map((x) => ({ ...root, position: { ...origin, x: x + index } })),
  }));
  const read: ReturnType<typeof bindRecording> = bindRecording({ tracks, effects });
  probes = 0;
  const requests: number[] = [63, 0, 62.5, 2.25, 63, 62.5];
  for (const filmSecond of requests) {
    const sample: Reader.ISample = { filmSecond, performers, shapes: [], flights: [], inHand: [], groupContacts: [], effects: [] };
    const result: Reader.ISample = read(sample, filmSecond);
    assert.equal(result.effects === sample.effects, !Number.isInteger(filmSecond));
    for (const [i, performer] of result.performers.entries())
      assert.equal(performer.root.position.x, filmSecond + i);
    result.performers[0]!.root.position.x = -100;
  }
  // Six bisections and at most two endpoint reads, independent of performer count.
  assert.ok(probes <= requests.length * 8, `${probes} schedule reads`);
});
