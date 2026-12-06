import type { IAutoMovieFilmTimeline } from "@automovie/interface";

import { AutoMovieEngineRenderTarget } from "../../render/AutoMovieEngineRenderTarget";
import { AutoMovieEngineCanonicalJson } from "../../text/AutoMovieEngineCanonicalJson";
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

describe("productionFilmEffectEditFingerprint", () => {
  test("digests the versioned edit record of the timeline", () => {
    const want = AutoMovieEngineRenderTarget.autoMovieRenderDigest(
      AutoMovieEngineCanonicalJson.canonicalize({
        protocol: "automovie.production-render-edit.v2",
        id: "film",
        fps: 24,
        totalFrames: 48,
        segments: [],
        omissions: [],
        tracks: { audio: [], captions: [], effects: [] },
      }),
    );
    assert.equal(productionFilmEffectEditFingerprint(TIMELINE), want);
  });

  test("ignores build provenance and follows every edit field", () => {
    const base = productionFilmEffectEditFingerprint(TIMELINE);
    assert.equal(
      productionFilmEffectEditFingerprint({ ...TIMELINE, builder: "builder-b", inputFingerprint: "input-b", sourceDigest: "source-b" }),
      base,
    );
    for (const edit of [
      { id: "film-2" },
      { fps: 25 },
      { frameRate: { numerator: 24, denominator: 1 } },
      { totalFrames: 49 },
    ])
      assert.notEqual(productionFilmEffectEditFingerprint({ ...TIMELINE, ...edit }), base, JSON.stringify(edit));
  });
});
