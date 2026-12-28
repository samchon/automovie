import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieQuaternion, IAutoMovieTrack } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { contactPieces } from "../test/clip-fitting/contactPieces";
import { watchHost } from "../test/watchHost";
import type { IClipBody } from "./IClipBody";
import type { IClipFrame } from "./IClipFrame";
import type { IClipPose } from "./IClipPose";
import { compareClipPoses } from "./compareClipPoses";
import { findContactSpans } from "./findContactSpans";
import { joinClipNumbers } from "./joinClipNumbers";
import { measureOmittedTrack } from "./measureOmittedTrack";
import { measurePoseRate } from "./measurePoseRate";
import { readClipRow } from "./readClipRow";
import { wantClipAttitudes } from "./wantClipAttitudes";

describe("Clip-fitting optimization guards (C88-C94)", (): void => {
  test("C88: findContactSpans locates the release without a square root in speed checks", (): void => {
    const frames: IClipFrame[] = Array.from({ length: 33 }, (_, i) => ({
      time: i / 32,
      jumps: false,
      places: new Float64Array(0),
      turns: new Float64Array(0),
      mirrors: new Float64Array(0),
      numbers: new Float64Array(0),
    }));
    const seen: readonly Float64Array[] = frames.map(({ time }) =>
      Float64Array.of(0.5 * time, Math.max(0, time - 0.5), 0),
    );
    // Avoid hypot (which uses sqrt + abs + divisions inside AutoMovieGeometryMath.hypot);
    // squared-speed comparison uses zero Math.sqrt calls.
    const { value: spans, calls } = watchHost(Math, "sqrt", () =>
      findContactSpans(
        { type: "found", distance: 0.1, speed: 2, gap: 0, least: 0 },
        contactPieces(frames.map(({ time }) => time), seen.flatMap((row) => [...row]), "linear"),
        1 / 1024,
        () => {},
      ),
    );
    assert.equal(spans.length, 1);
    assert.ok(Math.abs(spans[0]!.start) < 1e-9);
    assert.ok(Math.abs(spans[0]!.end - 0.6) <= 1 / 512);
    assert.equal(calls.length, 0, `expected 0 Math.sqrt calls in squared-speed check, got ${calls.length}`);
  });

  test.each([1, 2])("C88: exact ties and fast tangential speeds need one box per %i-second linear key", (duration) => {
    for (const count of [8, 16]) {
      const times = Array.from({ length: count + 1 }, (_, i) => i);
      for (const speed of [5, 4.99]) {
        const values = times.flatMap((t) => [3 * t, 0, 4 * t]);
        const pieces = [...contactPieces(times.map((t) => t * duration), values, "linear")];
        let visits: number = 0;
        const unresolved: number[] = [];
        const spans = findContactSpans(
          { type: "found", distance: 0, speed: speed / duration, gap: 0, least: 0 },
          pieces.map((piece) => ({
            ...piece,
            read: (start: number, end: number) => {
              assert.ok(++visits <= count, `${visits} boxes for ${count} segments`);
              return piece.read(start, end);
            },
          })), 1 / 1024, (start) => unresolved.push(start),
        );
        assert.deepEqual(unresolved, []);
        assert.deepEqual(spans.map(({ start, end }) => [start, end]), speed === 5 ? [[0, count * duration]] : []);
      }
    }
  });

  test.each([64, 128])("C89: joinClipNumbers interpolates %i coordinates without mapping the source array", (n) => {
    const from = Float64Array.from({ length: n }, (_, i) => i * 0.1);
    const fromRate = Float64Array.from({ length: n }, (_, i) => 0.5 + i * 0.01);
    const to = Float64Array.from({ length: n }, (_, i) => i * 0.1 + 1.2);
    const toRate = Float64Array.from({ length: n }, (_, i) => -0.3 + i * 0.02);
    // Old code calls from.map(...) -> allocates Float64Array(4) and writes/reads cubic per coordinate.
    let mapCalls: number = 0;
    const watchedFrom = new Proxy(from, {
      get(target, key) {
        if (key === "map") ++mapCalls;
        const value = Reflect.get(target, key, target);
        return typeof value === "function" ? value.bind(target) : value;
      },
    });
    const out = joinClipNumbers(watchedFrom, fromRate, to, toRate, 2, 0.5);
    assert.equal(out.length, n);
    // Verify exact Hermite value at u = 0.25, h = 2:
    // h00 = 2*(1/64) - 3*(1/16) + 1 = 27/32 = 0.84375
    // h10 = (1/64 - 2/16 + 1/4) * 2 = 9/32 = 0.28125
    // h01 = -2*(1/64) + 3*(1/16) = 5/32 = 0.15625
    // h11 = (1/64 - 1/16) * 2 = -3/32 = -0.09375
    for (let i: number = 0; i < n; ++i) {
      const expected: number =
        0.84375 * from[i]! + 0.28125 * fromRate[i]! + 0.15625 * to[i]! - 0.09375 * toRate[i]!;
      assert.ok(Math.abs(out[i]! - expected) < 1e-12, `coord ${i}: ${out[i]} vs ${expected}`);
    }
    assert.equal(mapCalls, 0, `the input array was mapped ${mapCalls} times`);
  });

  test.each([64, 128])("C90: wantClipAttitudes reads one compared inverse across %i frames", (frameCount) => {
    let comparedReads: number = 0;
    const rawTurns = Float64Array.of(0, 0, 0, 1, 0, 0.5, 0, Math.sqrt(0.75));
    const compared: IClipFrame = {
      time: 0,
      jumps: false,
      places: new Float64Array(6),
      turns: new Proxy(rawTurns, {
        get(target, key) {
          if (typeof key === "string" && /^[0-9]+$/.test(key)) ++comparedReads;
          const value = Reflect.get(target, key, target);
          return typeof value === "function" ? value.bind(target) : value;
        },
      }),
      mirrors: new Float64Array(2),
      numbers: new Float64Array(0),
    };
    const frames: IClipFrame[] = Array.from({ length: frameCount }, (_, i) => ({
      time: i * 0.05,
      jumps: false,
      places: new Float64Array(6),
      turns: Float64Array.of(0, 0, 0, 1, 0, 0.5, 0, Math.sqrt(0.75)),
      mirrors: new Float64Array(2),
      numbers: new Float64Array(0),
    }));
    // A half-turn about X or Z does not commute with the compared Y turn.
    frames[1]!.turns.set([1, 0, 0, 0], 4);
    frames[2]!.turns.set([0, 0, 1, 0], 4);
    const id: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
    const result = wantClipAttitudes(
      { link: 1, sources: [0, 1], share: 1, rest: id },
      frames,
      compared,
      id,
    );
    assert.equal(result.length, frameCount);
    const c = Math.sqrt(0.75);
    for (const [i, q] of result.entries()) {
      const expected = i === 1 ? [c, 0, -0.5, 0] : i === 2 ? [0.5, 0, c, 0] : [0, 0, 0, 1];
      for (const [axis, v] of [q.x, q.y, q.z, q.w].entries())
        assert.ok(Math.abs(v - expected[axis]!) < 1e-12, `frame ${i}, axis ${axis}`);
    }
    // Reading compared.turns once reads 4 numbers; reading per frame reads 64 * 4 = 256.
    assert.ok(comparedReads <= 12, `expected <= 12 compared.turns reads, got ${comparedReads}`);
  });

  test.each([256, 512])("C91: readClipRow binary-searches %i sorted rows", (rowCount) => {
    const raw = new Float64Array(rowCount * 3);
    for (let i: number = 0; i < rowCount; ++i) {
      raw[3 * i] = i;
      raw[3 * i + 1] = 3 * i + 2;
      raw[3 * i + 2] = -i;
    }
    let reads: number = 0;
    const watched = new Proxy(raw, {
      get(target, key) {
        if (typeof key === "string" && /^[0-9]+$/.test(key)) ++reads;
        const value = Reflect.get(target, key, target);
        return typeof value === "function" ? value.bind(target) : value;
      },
    });
    const at = rowCount - 15.5;
    const value: number = readClipRow(watched, 3, at, 1);
    assert.ok(Math.abs(value - (3 * at + 2)) < 1e-12);
    // One search key per level, then six values to interpolate.
    assert.ok(reads <= Math.log2(rowCount) + 1 + 6, `${reads} reads on ${rowCount} rows`);
  });

  test.each([40, 80])("C93: compareClipPoses bounds square roots across %i links and their sites", (linkCount) => {
    const siteCount: number = linkCount / 2;
    const oneLinks = new Float64Array(7 * linkCount);
    const otherLinks = new Float64Array(7 * linkCount);
    for (let i: number = 0; i < linkCount; ++i) {
      const a: number = 0.01 * (i + 1);
      oneLinks[7 * i] = i;
      oneLinks[7 * i + 6] = 1;
      otherLinks[7 * i] = i + 0.002 * i;
      otherLinks[7 * i + 3] = AutoMovieGeometryMath.sin(a / 2);
      otherLinks[7 * i + 6] = AutoMovieGeometryMath.cos(a / 2);
    }
    const oneSites = new Float64Array(3 * siteCount);
    const otherSites = new Float64Array(3 * siteCount);
    for (let i: number = 0; i < siteCount; ++i) otherSites[3 * i] = 0.01 * i;
    const one: IClipBody = { links: oneLinks, sites: oneSites };
    const other: IClipBody = { links: otherLinks, sites: otherSites };
    const { value: diff, calls } = watchHost(Math, "sqrt", () => compareClipPoses(one, other));
    assert.ok(Math.abs(diff.distance - 0.01 * (siteCount - 1)) < 1e-12);
    assert.ok(Math.abs(diff.angle - (0.01 * linkCount * 180) / Math.PI) < 1e-9);
    // Direct squared-distance + squared-chord tracking calls Math.sqrt <= 3 times (old code calls >= 60).
    assert.ok(calls.length <= 4, `expected <= 4 Math.sqrt calls across ${linkCount} links + ${siteCount} sites, got ${calls.length}`);
  });

  test.each([48, 96])("C94: measurePoseRate reads only two extra coordinates out of %i and cubic omission includes the interior extremum", (width) => {
    const frames: IClipFrame[] = [0, 1, 2].map((t) => ({
      time: t,
      jumps: false,
      places: new Float64Array(0),
      turns: new Float64Array(0),
      mirrors: new Float64Array(0),
      numbers: new Float64Array(0),
    }));
    let valueReads: number = 0;
    const poses: IClipPose[] = [0, 1, 2].map((t) => {
      const raw = Float64Array.from({ length: width }, (_, c) => t * (c + 1));
      return {
        root: Float64Array.of(0, 0, 0, 0, 0, 0, 1),
        values: new Proxy(raw, {
          get(target, key) {
            if (typeof key === "string" && /^[0-9]+$/.test(key)) ++valueReads;
            const value = Reflect.get(target, key, target);
            return typeof value === "function" ? value.bind(target) : value;
          },
        }),
      };
    });
    const sides = new Map<number, -1 | 0 | 1>([[3, -1], [7, 1]]);
    const rate = measurePoseRate(frames, poses, 1, false, sides);
    assert.ok(Math.abs(rate.values[3]! - 4) < 1e-12);
    assert.ok(Math.abs(rate.values[7]! - 8) < 1e-12);
    // Base centered pass reads 4 * 48 = 192; evaluating only the 2 side coordinates adds <= 12 reads
    // (old code calls measureClipRate over all 48 coords twice = +192 reads -> > 350).
    assert.ok(valueReads <= 4 * width + 12, `${valueReads} reads for ${width} coordinates and two sides`);

    const track: IAutoMovieTrack = {
      channel: { kind: "node", node: "n", path: "weights" },
      times: Array.from({ length: 17 }, (_, i) => i),
      values: Array.from({ length: 17 * 3 }, (_, idx) =>
        idx % 3 === 0 ? -1 : idx % 3 === 1 ? 0 : 1,
      ),
      interpolation: "cubicspline",
    };
    const miss: number = measureOmittedTrack(track, new Set());
    assert.ok(Math.abs(miss - 0.25) < 1e-12);
  });
});
