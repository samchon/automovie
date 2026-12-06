import type { IAutoMovieFilmTimeline } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { productionFilmEffectEditFingerprint } from "./productionFilmEffectEditFingerprint";

const TIMELINE: IAutoMovieFilmTimeline = {
  version: 1,
  builder: "builder-a",
  inputFingerprint: "input-a",
  sourceDigest: "source-a",
  id: "film",
  fps: 24,
  totalFrames: 48,
  segments: [],
  omissions: [],
  tracks: { audio: [], captions: [], effects: [] },
};

async function sha256(text: string): Promise<string> {
  const bytes: Uint8Array = new Uint8Array(
    await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text)),
  );
  return (
    "sha256:" +
    Array.from(bytes, (b: number): string => b.toString(16).padStart(2, "0")).join("")
  );
}

describe("productionFilmEffectEditFingerprint", () => {
  test("digests the canonical UTF-8 JSON of the versioned edit record", async () => {
    const expected: string = await sha256(
      '{"fps":24,"id":"film","omissions":[],"protocol":"automovie.production-render-edit.v2","segments":[],"totalFrames":48,"tracks":{"audio":[],"captions":[],"effects":[]}}',
    );
    assert.equal(productionFilmEffectEditFingerprint(TIMELINE), expected);
  });

  test("ignores build provenance and follows every edit field", () => {
    const base: string = productionFilmEffectEditFingerprint(TIMELINE);
    assert.equal(
      productionFilmEffectEditFingerprint({
        ...TIMELINE,
        builder: "builder-b",
        inputFingerprint: "input-b",
        sourceDigest: "source-b",
      }),
      base,
    );
    for (const edit of [
      { id: "film-2" },
      { fps: 25 },
      { frameRate: { numerator: 24, denominator: 1 } },
      { totalFrames: 49 },
    ])
      assert.notEqual(
        productionFilmEffectEditFingerprint({ ...TIMELINE, ...edit }),
        base,
        JSON.stringify(edit),
      );
  });
});
