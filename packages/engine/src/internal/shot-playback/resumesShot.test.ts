import type { IAutoMovieSequenceEntry, IAutoMoviePlaybackEntry } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { resumesShot } from "./resumesShot";

function entry(over: Partial<IAutoMovieSequenceEntry>): IAutoMovieSequenceEntry {
  return { shot: "s", trim: null, transition: null, ...over };
}

function play(entryIndex: number, over: Partial<IAutoMoviePlaybackEntry> = {}): IAutoMoviePlaybackEntry {
  return { entry: entryIndex, shot: "s", start: 0, played: 2, offset: 1, ...over };
}

describe("resumesShot", (): void => {
  test("resumes when the next trim starts where the outgoing trim ends", (): void => {
    const shots: IAutoMovieSequenceEntry[] = [entry({ trim: { start: 1, duration: 2 } }), entry({ trim: { start: 3, duration: 1 } })];
    assert.equal(resumesShot(shots, play(0), play(1)), true);
  });

  test("measures an untrimmed outgoing entry by its offset and rated play", (): void => {
    const shots: IAutoMovieSequenceEntry[] = [entry({}), entry({ trim: { start: 5, duration: 1 } })];
    // 1 + 2 × 2 = 5.
    assert.equal(resumesShot(shots, play(0, { playbackRate: 2 }), play(1)), true);
    assert.equal(resumesShot(shots, play(0), play(1)), false);
  });

  test("prefers the exact source end", (): void => {
    const shots: IAutoMovieSequenceEntry[] = [
      entry({ trim: { start: 1, duration: 2 }, exactSourceEnd: 4 }),
      entry({ trim: { start: 4, duration: 1 } }),
    ];
    assert.equal(resumesShot(shots, play(0), play(1)), true);
  });

  test("does not resume across a gap, another shot, a transition or an untrimmed next entry", (): void => {
    const shots: IAutoMovieSequenceEntry[] = [
      entry({ trim: { start: 1, duration: 2 } }),
      entry({ trim: { start: 3, duration: 1 } }),
      entry({ trim: { start: 3, duration: 1 } }),
    ];
    assert.equal(resumesShot(shots, play(0), play(2)), false);
    assert.equal(resumesShot(shots, play(0), play(1, { shot: "t" })), false);
    const cut = { kind: "dissolve", duration: 1 } as unknown as IAutoMovieSequenceEntry["transition"];
    assert.equal(resumesShot([shots[0]!, entry({ trim: { start: 3, duration: 1 }, transition: cut })], play(0), play(1)), false);
    assert.equal(resumesShot([shots[0]!, entry({})], play(0), play(1)), false);
  });
});
