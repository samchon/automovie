import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieClip, IAutoMovieTrack } from "@automovie/interface";

import { prepareClipSequence } from "./prepareClipSequence";
import { prepareTracks } from "./prepareTracks";

function translation(node: string, times: number[]): IAutoMovieTrack {
  return {
    channel: { kind: "node", node, path: "translation" },
    interpolation: "linear",
    times,
    values: times.flatMap((time) => [time, 0, 0]),
  };
}

function clip(id: string, tracks: IAutoMovieTrack[]): IAutoMovieClip {
  return { id, name: null, duration: 4, loop: "none", tracks };
}

describe("prepareClipSequence", () => {
  // "cart" is keyed by both clips, the later one from 2 s; "dog" only by the first.
  const clips = [
    clip("walk", [translation("cart", [0, 4]), translation("dog", [1, 3])]),
    clip("stop", [translation("cart", [2, 4]), translation("bird", [0, 1])]),
  ];
  const sequence = prepareClipSequence(clips);

  test("lists each channel once in first-seen order and admits every clip", () => {
    const own = clips.map((clip) => prepareTracks(clip));
    assert.deepEqual(sequence.keys, [own[0]!.keys[0], own[0]!.keys[1], own[1]!.keys[1]]);
    assert.equal(sequence.clips.length, 2);
    assert.equal(sequence.select.length, 3);
  });

  test("selects each channel's latest started track", () => {
    const ordinals = sequence.shared ? [] : undefined;
    const pick = (channel: number, t: number) => {
      const winner = sequence.select[channel]!(t, ordinals === undefined ? undefined : []);
      return winner === undefined ? undefined : [winner.clip, winner.track.start];
    };
    assert.deepEqual(pick(0, 1), [0, 0]);
    assert.deepEqual(pick(0, 2), [1, 2]);
    assert.deepEqual(pick(0, 3.5), [1, 2]);
    assert.deepEqual(pick(1, 0.5), undefined);
    assert.deepEqual(pick(1, 2), [0, 1]);
    assert.deepEqual(pick(2, 0), [1, 0]);
  });

  test("binds equal key times across clips to one sequence clock (#4697)", () => {
    const shared = prepareClipSequence([
      clip("a", [translation("cart", [0, 1, 2, 3]), translation("dog", [0, 0.5, 3])]),
      clip("b", [translation("cow", [0, 0.5, 2.5]), translation("bird", [0, 1, 2, 3])]),
    ]);
    assert.deepEqual(shared.clocks, [[0, 1], [2, 0]]);
    // Two-key tracks need no search and bind no clock.
    assert.deepEqual(sequence.clocks, [[], []]);
  });

  test("refuses a malformed track in any clip at preparation", () => {
    assert.throws(() => prepareClipSequence([clips[0]!, clip("bad", [{ ...translation("cart", [0, 1]), values: [0] }])]));
  });

  test("deduplicates many distinct clip sequence clocks in linear work (NM68)", () => {
    const run = (count: number): number => {
      let elementReads: number = 0;
      const many: IAutoMovieClip[] = Array.from(
        { length: count },
        (_: unknown, i: number): IAutoMovieClip => {
          const raw: number[] = [0, 0.5 + (i + 1) / (count + 2), 2, 4];
          const tracked: number[] = new Proxy(raw, {
            get(target, prop, receiver) {
              if (typeof prop === "string" && /^\d+$/.test(prop))
                elementReads += 1;
              return Reflect.get(target, prop, receiver);
            },
          });
          return clip(`c${i}`, [translation(`n${i}`, tracked)]);
        },
      );
      const prepared = prepareClipSequence(many);
      assert.equal(prepared.clocks.length, count);
      return elementReads;
    };
    const reads80: number = run(80);
    const reads160: number = run(160);
    assert.ok(
      reads160 <= 25 * 160,
      `expected <= 4000 key-time reads for 160 clips, got ${reads160} (80 clips: ${reads80})`,
    );
    assert.ok(
      reads160 <= reads80 * 2.5,
      `expected linear scaling, got ${reads80} -> ${reads160}`,
    );
  });
});
