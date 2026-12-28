import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieClip, IAutoMovieTrack } from "@automovie/interface";

import { prepareTracks } from "./prepareTracks";

function track(
  node: string,
  times: number[],
  values: number[],
  interpolation: IAutoMovieTrack["interpolation"] = "linear",
): IAutoMovieTrack {
  return {
    channel: { kind: "node", node, path: "translation" },
    interpolation,
    times,
    values,
  };
}

const A: number[] = [0, 1, 2, 4];
const B: number[] = [0, 0.5, 2, 4];

describe("prepareTracks", () => {
  test("shares one clock among all tracks on equal key times, adjacent or not", () => {
    const clip: IAutoMovieClip = {
      id: "clip",
      name: null,
      duration: 4,
      loop: "none",
      tracks: [
        track("a", [...A], [0, 0, 0, 1, 1, 1, 2, 2, 2, 4, 4, 4]),
        track("b", [...B], [0, 0, 0, 5, 5, 5, 6, 6, 6, 8, 8, 8]),
        track("c", [...A], [9, 9, 9, 8, 8, 8, 7, 7, 7, 6, 6, 6], "step"),
        track("d", [...A], [1, 2, 3, 1, 2, 3, 1, 2, 3, 1, 2, 4]),
        track("e", [0, 4], [0, 0, 0, 4, 4, 4]),
      ],
    };
    const prepared = prepareTracks(clip);
    // Two distinct key-time arrays of three or more keys: one search each per
    // sample. Sharing only adjacent equal clocks, as before, searched three
    // times (a, b, then c and d together).
    assert.equal(prepared.clocks.length, 2);
    assert.deepEqual(
      prepared.tracks.map(({ clock }) => clock),
      [0, 1, 0, 0, -1],
    );
  });

  test("searches no key times for a track that holds one value", () => {
    const still: number[] = [1, 2, 3, 1, 2, 3, 1, 2, 3, 1, 2, 3];
    // Tangent before, value and tangent after of each key.
    const cubic = (tangent: number): number[] => A.flatMap(() => [0, 0, 0, 1, 2, 3, 0, 0, tangent]);
    const prepared = prepareTracks({
      id: "clip",
      name: null,
      duration: 4,
      loop: "none",
      tracks: [
        track("linear", [...A], still),
        track("step", [...A], still, "step"),
        track("cubic", [...A], cubic(0), "cubicspline"),
        // Equal values, but the curve leaves them between the keys.
        track("bent", [...B], cubic(1), "cubicspline"),
      ],
    });
    assert.deepEqual(prepared.tracks.map(({ clock }) => clock), [-1, -1, -1, 0]);
    assert.deepEqual(prepared.times, [B]);
    for (const { read } of prepared.tracks.slice(0, 3)) {
      const value: number[] = read(1.5, 0);
      value[0] = 42;
      assert.deepEqual(read(1.5, 0), [1, 2, 3]);
    }
  });

  test("tells signed-zero key times apart", () => {
    const prepared = prepareTracks({
      id: "clip",
      name: null,
      duration: 4,
      loop: "none",
      tracks: [
        track("a", [0, 1, 4], [0, 0, 0, 1, 1, 1, 4, 4, 4]),
        track("b", [-0, 1, 4], [0, 0, 0, 1, 1, 1, 4, 4, 4]),
      ],
    });
    assert.equal(prepared.clocks.length, 2);
  });

  test("reads each track by the segment its clock finds", () => {
    const prepared = prepareTracks({
      id: "clip",
      name: null,
      duration: 4,
      loop: "none",
      tracks: [
        track("a", [...A], [0, 0, 0, 1, 1, 1, 2, 2, 2, 4, 4, 4]),
        track("c", [...A], [9, 9, 9, 8, 8, 8, 7, 7, 7, 6, 6, 6], "step"),
      ],
    });
    const segment: number = prepared.clocks[0]!(3);
    assert.equal(segment, 2);
    // Linear: halfway from 2 to 4 between the keys at 2 s and 4 s.
    assert.deepEqual(prepared.tracks[0]!.read(3, segment), [3, 3, 3]);
    // Step holds the key at 2 s; an exact interior key starts its segment.
    assert.deepEqual(prepared.tracks[1]!.read(3, segment), [7, 7, 7]);
    assert.deepEqual(
      prepared.tracks[1]!.read(2, prepared.clocks[0]!(2)),
      [7, 7, 7],
    );
  });

  test("refuses a duplicate channel key and an unreadable track", () => {
    assert.throws(
      () =>
        prepareTracks({
          id: "clip",
          name: null,
          duration: 4,
          loop: "none",
          tracks: [track("a", [0, 4], [0, 0, 0, 1, 1, 1]), track("a", [0, 4], [0, 0, 0, 1, 1, 1])],
        }),
      /duplicate track channel "node:a:translation"/,
    );
    assert.throws(
      () =>
        prepareTracks({
          id: "clip",
          name: null,
          duration: 4,
          loop: "none",
          tracks: [track("a", [0, 4], [0, 0, 0])],
        }),
      /^Error: track "node:a:translation" /,
    );
  });

  test("deduplicates many distinct track clocks in linear work instead of quadratic scans (NM68)", () => {
    const run = (count: number): number => {
      let elementReads: number = 0;
      const tracks: IAutoMovieTrack[] = Array.from(
        { length: count },
        (_: unknown, i: number): IAutoMovieTrack => {
          const raw: number[] = [0, 0.5 + (i + 1) / (count + 2), 2, 4];
          const tracked: number[] = new Proxy(raw, {
            get(target, prop, receiver) {
              if (typeof prop === "string" && /^\d+$/.test(prop))
                elementReads += 1;
              return Reflect.get(target, prop, receiver);
            },
          });
          return track(
            `n${i}`,
            tracked,
            [0, 0, 0, 1, 0, 0, 2, 0, 0, 4, 0, 0],
          );
        },
      );
      const prepared = prepareTracks({
        id: "many",
        name: null,
        duration: 4,
        loop: "none",
        tracks,
      });
      assert.equal(prepared.clocks.length, count);
      return elementReads;
    };
    const reads100: number = run(100);
    const reads200: number = run(200);
    // Linear validation + O(1) trie lookup stays <= 20 reads/track; quadratic scan exceeds 40,000 for 200.
    assert.ok(
      reads200 <= 20 * 200,
      `expected <= 4000 key-time reads for 200 tracks, got ${reads200} (100 tracks: ${reads100})`,
    );
    assert.ok(
      reads200 <= reads100 * 2.5,
      `expected linear scaling, got ${reads100} -> ${reads200}`,
    );
  });
});
