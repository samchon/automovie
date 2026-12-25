import type {
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedFrameDerived,
  IAutoMovieRig,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { playStated } from "../test/playStated";
import { frameParts } from "./frameParts";
import { instantRange } from "./instantRange";
import { prepareFramePlayer } from "./prepareFramePlayer";
import { prepareTrack } from "./prepareTrack";
import { prepareWay } from "./prepareWay";
import { sampleSeen } from "./sampleSeen";
import { sourceWay } from "./sourceWay";
import { viewPieces } from "./viewPieces";

const BLOCK: IAutoMovieRig = {
  type: "rig",
  id: "block",
  materials: [],
  sites: [],
  links: [{ id: "body", mass: null, solids: [] }],
};

describe("Round 2 P1 #11-#12 motion-measuring cycle, dead-preparation, and bounded-retention guards", (): void => {
  test("P1 #11: frameParts and prepareFramePlayer handle cyclic held references without stack overflow while keeping shared acyclic DAG children legal", (): void => {
    const fixed: IAutoMovieResolvedFrame = {
      type: "fixed",
      body: 0,
      link: 0,
      site: -1,
      transform: {
        position: { x: 0, y: 0, z: 0 },
        rotation: { x: 0, y: 0, z: 0, w: 1 },
      },
    };
    // Shared acyclic DAG child: both slots point to `fixed`.
    const sharedParent: IAutoMovieResolvedFrameDerived = {
      type: "derived",
      rule: {
        type: "between",
        members: [
          { frame: { type: "body", body: "mover" }, weight: 1 },
          { frame: { type: "body", body: "mover" }, weight: 1 },
        ],
      },
      of: [fixed, fixed],
      bodies: Int32Array.of(0),
      statements: new Int32Array(0),
      moment: -1,
    };
    assert.deepEqual(frameParts(sharedParent), [fixed, fixed, sharedParent]);

    // Self-referential and mutually-cyclic malformed held frames must not overflow the stack.
    const selfHeld: {
      type: "derived";
      rule: IAutoMovieResolvedFrameDerived["rule"];
      of: IAutoMovieResolvedFrame[];
      bodies: Int32Array;
      statements: Int32Array;
      moment: number;
    } = {
      type: "derived",
      rule: {
        type: "held",
        frame: { type: "body", body: "mover" },
        at: { type: "instant", id: "start" },
      },
      of: [],
      bodies: Int32Array.of(0),
      statements: new Int32Array(0),
      moment: 0,
    };
    selfHeld.of.push(selfHeld);
    assert.deepEqual(frameParts(selfHeld), [selfHeld]);

    const mutualA: typeof selfHeld = { ...selfHeld, of: [] };
    const mutualB: typeof selfHeld = { ...selfHeld, of: [] };
    mutualA.of.push(mutualB);
    mutualB.of.push(mutualA);
    assert.equal(frameParts(mutualA).length, 2);

    const played = playStated({
      end: 1,
      bodies: [{ id: "mover", rig: BLOCK, place: [[0, 1], 0, 0] }],
      statements: [],
    });
    const context = {
      staging: played.staging,
      schedule: played.schedule,
      pieces: viewPieces(played.staging, played.motion),
      motion: played.motion,
      laid: null,
      tracks: [],
    };
    const playerSelf = prepareFramePlayer(context, [selfHeld]);
    const resSelf = playerSelf.place([selfHeld], 0.5, "right");
    assert.ok(!Array.isArray(resSelf) && "type" in resSelf && resSelf.type === "open");

    const playerMutual = prepareFramePlayer(context, [mutualA]);
    const resMutual = playerMutual.place([mutualA], 0.5, "right");
    assert.ok(!Array.isArray(resMutual) && "type" in resMutual && resMutual.type === "open");
  });

  test("P1 #12: sourceWay order=1 performs 0 speed reads at construction and 1 per distinct (second, side)", (): void => {
    let speedCalls: number = 0;
    const edges: number[] = Array.from({ length: 16 }, (_, i) => (i + 1) * 0.25);
    const source = sourceWay({
      speed: (second) => {
        ++speedCalls;
        return 2 * second + 1;
      },
      absent: () => null,
      order: 1,
      unit: "m/s",
      begun: 0,
      ended: 4,
      edges,
      resolution: 1e-4,
      shortest: 1e-3,
    });
    assert.equal(speedCalls, 0, "order=1 must perform 0 speed reads at construction");

    const first = source.read(1.25, "right");
    assert.equal(speedCalls, 1);
    assert.ok(first.type === "range" && first.first === 3.5);
    // Re-reading the same (second, side) hits sampleSeen.
    const repeat = source.read(1.25, "right");
    assert.equal(speedCalls, 1);
    assert.deepEqual(repeat, first);
    // Reading opposite side evaluates once more.
    const left = source.read(1.25, "left");
    assert.equal(speedCalls, 2);
    assert.ok(left.type === "range" && left.first === 3.5);
  });

  test("P1 #12: prepareWay, sampleSeen, and prepareTrack bound off-knot retention across 256/512 queries with identical A/B/A answers", (): void => {
    // 1. prepareWay bounded off-knot retention + identical A/B/A answers.
    let waySpeedCalls: number = 0;
    const way = prepareWay({
      speeds: () => {
        ++waySpeedCalls;
        return [3];
      },
      begun: 0,
      cuts: [0, 1, 2],
      whole: 2,
      resolution: 1e-4,
      shortest: 1e-3,
    });
    const probeA: number = 0.123456;
    const ansA1 = way(probeA);
    assert.ok(Array.isArray(ansA1));
    // Flood with 256 fresh off-knot queries; probeA must be evicted (proving bounded cache, not unbounded Map).
    for (let i: number = 1; i <= 256; ++i) way(0.2 + (i * 0.7) / 257);
    const callsBeforeA2: number = waySpeedCalls;
    const ansA2 = way(probeA);
    assert.ok(waySpeedCalls > callsBeforeA2, "prepareWay must evict old off-knot queries rather than retain unboundedly");
    assert.deepEqual(ansA2, ansA1, "A/B/A answers must match bit-for-bit");
    // Flood with 256 more (512 total): working set stays bounded and A/B/A still matches.
    for (let i: number = 1; i <= 256; ++i) way(1.1 + (i * 0.7) / 257);
    const ansA3 = way(probeA);
    assert.deepEqual(ansA3, ansA1);

    // 2. sampleSeen bounded off-knot retention + identical A/B/A answers.
    let seenCalls: number = 0;
    const sampler = sampleSeen((second) => {
      ++seenCalls;
      return instantRange(second * 5);
    });
    const sA1 = sampler.read(0.111, "right");
    for (let i: number = 1; i <= 256; ++i)
      sampler.read(0.2 + i * 0.001, "right");
    const callsBeforeSA2: number = seenCalls;
    const sA2 = sampler.read(0.111, "right");
    assert.equal(seenCalls, callsBeforeSA2 + 1, "sampleSeen must evict stale off-knot entries");
    assert.deepEqual(sA2, sA1);

    // 3. prepareTrack reuses default table (same pair identity) across 256 reads and bounds retention.
    const played = playStated({
      end: 2,
      bodies: [{ id: "mover", rig: BLOCK, place: [[0, 2], 0, 0] }],
      statements: [],
    });
    let ofReads: number = 0;
    const fixed: IAutoMovieResolvedFrame = {
      type: "fixed",
      body: 0,
      link: 0,
      site: -1,
      transform: {
        position: { x: 0, y: 0, z: 0 },
        rotation: { x: 0, y: 0, z: 0, w: 1 },
      },
    };
    const wrapped: IAutoMovieResolvedFrameDerived = {
      type: "derived",
      rule: {
        type: "offset",
        from: { type: "body", body: "mover" },
        by: {
          position: { x: 0.1, y: 0, z: 0 },
          rotation: { x: 0, y: 0, z: 0, w: 1 },
        },
      },
      get of(): readonly IAutoMovieResolvedFrame[] {
        ++ofReads;
        return [fixed];
      },
      bodies: Int32Array.of(0),
      statements: new Int32Array(0),
      moment: -1,
    };
    const world: IAutoMovieResolvedFrame = {
      type: "fixed",
      body: -1,
      link: -1,
      site: -1,
      transform: {
        position: { x: 0, y: 0, z: 0 },
        rotation: { x: 0, y: 0, z: 0, w: 1 },
      },
    };
    const track = prepareTrack(
      {
        staging: played.staging,
        schedule: played.schedule,
        pieces: viewPieces(played.staging, played.motion),
        motion: played.motion,
        laid: null,
        tracks: [],
      },
      world,
      wrapped,
      { start: 0, end: 2 },
    );
    const ofReadsAfterPrep: number = ofReads;
    const tA1 = track.read(0.01, "right");
    for (let i: number = 1; i <= 256; ++i)
      track.read(0.05 + (i * 1.9) / 257, "right");
    const tA2 = track.read(0.01, "right");
    assert.deepEqual(tA2, tA1);
    // `ofReads` must NOT grow by 256*3 from rebuilding `buildAskedTable` on every call;
    // only FrameReading.place reads `of` once per placement (no extra buildAskedTable walk!).
    assert.ok(
      ofReads - ofReadsAfterPrep <= 260,
      `prepareTrack must reuse defaultTable across 256 reads (got ${ofReads - ofReadsAfterPrep} .of accesses)`,
    );
  });
});
