import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { IAutoMovieFilmTimeline } from "@automovie/interface";
import { describe, test } from "vitest";
import { AutoMovieEngineEffect } from "./AutoMovieEngineEffect";
import { filmEffectCue } from "../internal/test/engine/filmEffectCue";
import { filmEffectTimeline } from "../internal/test/engine/filmEffectTimeline";
import { AutoMovieEngineCanonicalJson } from "../text/AutoMovieEngineCanonicalJson";

describe("AutoMovieEngineEffect.productionFilmEffectEditFingerprint", (): void => {
  /**
   * The effect edit digest follows normalized edit fields and excludes builder
   * provenance.
   *
   * Scenarios:
   *
   * 1. Compare a literal canonical edit record with the engine digest using Node
   *    SHA-256.
   * 2. Changing builder provenance preserves the digest.
   * 3. Changing edit length, segment source, effect intensity or rational rate
   *    changes it.
   *
   * @evidence contracts/development/common.md#meaningful-documentation The scenarios identify which normalized edit fields affect the digest and the builder metadata that does not.
   * @evidence contracts/development/testing.md#behavioral-verification The test calls the public edit fingerprint, compares it with Node SHA-256 over a fixture-built canonical record, and changes one edit field or builder at a time.
   * @evidence contracts/development/testing.md#independent-expectations The fixture independently assembles the protocol fields before using the canonical JSON serializer and Node hash. Altering total frames, segment source, intensity or rate changes that payload. Builder identity is outside the record.
   */
  test("the effect edit digest follows normalized edit fields and excludes builder provenance", (): void => {
    function nodeProtocolDigest(timeline: IAutoMovieFilmTimeline): string {
      return `sha256:${createHash("sha256")
        .update(
          AutoMovieEngineCanonicalJson.canonicalize({
            protocol: "automovie.production-render-edit.v2",
            id: timeline.id,
            fps: timeline.fps,
            frameRate: timeline.frameRate,
            totalFrames: timeline.totalFrames,
            segments: timeline.segments,
            omissions: timeline.omissions,
            tracks: timeline.tracks,
          }),
          "utf8",
        )
        .digest("hex")}`;
    }
    const minimal: IAutoMovieFilmTimeline = {
      ...filmEffectTimeline([]),
      id: "f",
      totalFrames: 1,
      segments: [],
    };
    const text: string =
      '{"fps":24,"id":"f","omissions":[],"protocol":"automovie.production-render-edit.v2","segments":[],"totalFrames":1,"tracks":{"audio":[],"captions":[],"effects":[]}}';
    assert.deepEqual([
        AutoMovieEngineEffect.productionFilmEffectEditFingerprint(minimal),
        nodeProtocolDigest(minimal),
      ], [
        `sha256:${createHash("sha256").update(Buffer.from(text, "utf8")).digest("hex")}`,
        `sha256:${createHash("sha256").update(Buffer.from(text, "utf8")).digest("hex")}`,
      ], "a minimal edit hashes its hand-written canonical protocol text");

    const base: IAutoMovieFilmTimeline = filmEffectTimeline();
    const fingerprint: string =
      AutoMovieEngineEffect.productionFilmEffectEditFingerprint(base);
    assert.deepEqual(fingerprint, nodeProtocolDigest(base), "a full edit has one fingerprint through the engine and through Node");
    assert.deepEqual({
        compileInput:
          AutoMovieEngineEffect.productionFilmEffectEditFingerprint({
            ...base,
            inputFingerprint: `sha256:${"e".repeat(64)}`,
          }) === fingerprint,
        sourceDigest:
          AutoMovieEngineEffect.productionFilmEffectEditFingerprint({
            ...base,
            sourceDigest: `sha256:${"e".repeat(64)}`,
          }) === fingerprint,
        builder:
          AutoMovieEngineEffect.productionFilmEffectEditFingerprint({
            ...base,
            builder: "other",
          }) === fingerprint,
        totalFrames:
          AutoMovieEngineEffect.productionFilmEffectEditFingerprint({
            ...base,
            totalFrames: 49,
          }) === fingerprint,
        sourceFrame:
          AutoMovieEngineEffect.productionFilmEffectEditFingerprint({
            ...base,
            segments: [{ ...base.segments[0]!, sourceInFrame: 1 }],
          }) === fingerprint,
        intensity:
          AutoMovieEngineEffect.productionFilmEffectEditFingerprint({
            ...base,
            tracks: {
              ...base.tracks,
              effects: [
                filmEffectCue({ intensity: 0.25 }),
                base.tracks.effects[1]!,
              ],
            },
          }) === fingerprint,
        frameRate:
          AutoMovieEngineEffect.productionFilmEffectEditFingerprint({
            ...base,
            frameRate: { numerator: 24, denominator: 1 },
          }) === fingerprint,
      }, {
        compileInput: true,
        sourceDigest: true,
        builder: true,
        totalFrames: false,
        sourceFrame: false,
        intensity: false,
        frameRate: false,
      }, "only edit fields move the fingerprint");
  });
});
