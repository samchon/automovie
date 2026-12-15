import assert from "node:assert/strict";
import { test } from "vitest";

import type { AutoMovieMotionTracks } from "../../primitives/human/perform/AutoMovieMotionTracks";
import { hydrateMotionTracks } from "./hydrateMotionTracks";

test("indexes exact cuts once and refuses missing or duplicate times without resampling", (): void => {
  let reads: number = 0;
  const samples: AutoMovieMotionTracks.ISample[] = [0, 0.25, 1].map(
    (time: number): AutoMovieMotionTracks.ISample => ({
      get time(): number { reads++; return time; },
      poses: { actor: { skeleton: String(time), root: null, joints: [] } },
      props: {},
    }),
  );
  const verdicts: AutoMovieMotionTracks.IBaked["verdicts"] = { findings: [], coverage: [] };
  const playback: AutoMovieMotionTracks.IPlayback = hydrateMotionTracks({ samples, verdicts });
  const prepared: number = reads;
  assert.equal(prepared, samples.length);
  for (const t of [1, 0.25, 0, 0.25, 1])
    assert.equal(playback.time(t).poses.actor!.skeleton, String(t));
  assert.equal(reads, prepared);
  assert.equal(playback.verdicts, verdicts);
  assert.throws(() => playback.time(0.5), /No baked motion sample/u);
  assert.throws(() => hydrateMotionTracks({
    samples: [...samples, samples[0]!], verdicts,
  }), /Duplicate/u);
});
