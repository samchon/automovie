import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IBlink } from "./IBlink";
import type { IFaceSource } from "./IFaceSource";
import type { IGazeShift } from "./IGazeShift";
import { prepareBlinks } from "./prepareBlinks";
import { readBlink } from "./readBlink";
import { scheduleBlinks } from "./scheduleBlinks";

const seed = "0123456789abcdef";

function draw(props: Partial<scheduleBlinks.IProps>): IBlink[] {
  return scheduleBlinks({ start: 0, end: 10, coupled: true, doubled: 0, held: 0, shifts: [], phrases: [], waiting: () => 0,
    seed, closed: () => false, ...props });
}

function onsets(blinks: readonly IBlink[]): number[] {
  return blinks.map((blink) => blink.start);
}

describe("prepareBlinks", () => {
  test("the lids fall faster than they rise, and reach rest without a step", () => {
    for (const blink of draw({ end: 600, rate: 15 })) {
      const falling: number = blink.closed - blink.start;
      const rising: number = blink.end - blink.opening;
      assert.ok(falling < rising);
      assert.equal(readBlink(blink, blink.start), 0);
      assert.equal(readBlink(blink, blink.closed), 1);
      assert.equal(readBlink(blink, blink.opening), 1);
      assert.equal(readBlink(blink, blink.end), 0);
      // Half of the lid's way back is behind it well before half of the time.
      assert.ok(readBlink(blink, blink.opening + rising / 2) < 0.2);
      for (const edge of [blink.start, blink.closed, blink.opening, blink.end])
        assert.ok(Math.abs(readBlink(blink, edge + 1e-5) - readBlink(blink, edge - 1e-5)) < 1e-4);
    }
  });

  test("spontaneous blinks keep the authored rate, never meet and are not periodic", () => {
    const blinks: readonly IBlink[] = draw({ end: 36000, rate: 15 });
    assert.ok(Math.abs(blinks.length / 600 - 15) < 0.5, `${blinks.length / 600} a minute`);
    const gaps: number[] = [];
    for (let i = 1; i < blinks.length; ++i) {
      assert.ok(blinks[i]!.start > blinks[i - 1]!.end);
      gaps.push(blinks[i]!.start - blinks[i - 1]!.end);
    }
    const mean: number = gaps.reduce((sum, gap) => sum + gap, 0) / gaps.length;
    const spread: number = Math.sqrt(gaps.reduce((sum, gap) => sum + (gap - mean) ** 2, 0) / gaps.length);
    assert.ok(Math.abs(spread / mean - 0.77) < 0.05, `a coefficient of variation of ${spread / mean}`);
  });

  test("one seed gives the same blinks in every read, and another seed gives others", () => {
    assert.deepEqual(draw({ rate: 15 }), draw({ rate: 15 }));
    assert.notDeepEqual(onsets(draw({ rate: 15 })), onsets(draw({ rate: 15, seed: "fedcba9876543210" })));
  });

  test("a large shift of gaze brings a blink just after it starts, a small one brings none", () => {
    const shifts: IGazeShift[] = Array.from({ length: 1000 }, (_, i) => ({ onset: i, degrees: 40 }));
    const large: readonly IBlink[] = draw({ end: 1000, shifts });
    assert.ok(Math.abs(large.length / 1000 - 0.97) < 0.02, `${large.length}`);
    for (const { start } of large) assert.ok(start % 1 >= 0.01 && start % 1 <= 0.03);
    const least: readonly IBlink[] = draw({ end: 1000, shifts: shifts.map((shift) => ({ ...shift, degrees: 20 })) });
    assert.ok(Math.abs(least.length / 1000 - 0.65) < 0.05, `${least.length}`);
    assert.deepEqual(draw({ end: 1000, shifts: shifts.map((shift) => ({ ...shift, degrees: 19 })) }), []);
    // A spontaneous blink gives way to one that a shift brings.
    const both: readonly IBlink[] = draw({ end: 1000, rate: 30, shifts });
    for (let i = 1; i < both.length; ++i) assert.ok(both[i]!.start >= both[i - 1]!.end);
    for (const { start } of large) assert.ok(onsets(both).includes(start));
  });

  test("the blinks that wait for a pause start as the phrase ends, and the others anywhere", () => {
    const phrases = Array.from({ length: 200 }, (_, i) => ({ start: 5 * i, end: 5 * i + 4, ending: "level" as const }));
    function inside(blinks: readonly IBlink[]): number {
      return blinks.filter(({ start }) => phrases.some((phrase) => start >= phrase.start && start < phrase.end)).length;
    }
    const patient: readonly IBlink[] = draw({ end: 1000, rate: 15, phrases, waiting: () => 1 });
    assert.equal(inside(patient), 0);
    assert.ok(patient.filter(({ start }) => phrases.some((phrase) => start === phrase.end)).length > patient.length / 2);
    const most: readonly IBlink[] = draw({ end: 1000, rate: 15, phrases, waiting: () => 0.7 });
    const free: readonly IBlink[] = draw({ end: 1000, rate: 15, phrases });
    assert.ok(inside(free) / free.length > 0.7);
    assert.ok(inside(most) > 0 && inside(most) / most.length < inside(free) / free.length / 2);
  });

  test("the second blink of a double falls as the first has reopened the lids, and the pair keeps the rate", () => {
    const pairs: readonly IBlink[] = draw({ end: 36000, rate: 15, doubled: 1 });
    assert.equal(pairs.length % 2, 0);
    for (let i = 0; i < pairs.length; i += 2) assert.equal(pairs[i + 1]!.start, pairs[i]!.end);
    assert.ok(Math.abs(pairs.length / 1200 - 15) < 0.5, `${pairs.length / 1200} pairs a minute`);
    function share(doubled: number): number {
      const blinks: readonly IBlink[] = draw({ end: 36000, rate: 15, doubled });
      const seconds: number = blinks.filter(({ start }, i) => i > 0 && start === blinks[i - 1]!.end).length;
      return seconds / (blinks.length - seconds);
    }
    assert.equal(share(0), 0);
    assert.ok(Math.abs(share(0.3) - 0.3) < 0.02, `${share(0.3)}`);
  });

  test("a full mind blinks only as the gaze shifts, and a shift that brings no blink of its own releases one", () => {
    // The shifts are too small to bring a blink themselves.
    const shifts: readonly IGazeShift[] = Array.from({ length: 100 }, (_, i) => ({ onset: 10 * i + 5, degrees: 4 }));
    function released(blinks: readonly IBlink[]): number {
      return blinks.filter(({ start }) => start % 10 >= 5.01 - 1e-9 && start % 10 <= 5.03 + 1e-9).length;
    }
    for (const coupled of [true, false]) {
      const full: readonly IBlink[] = draw({ end: 1000, rate: 15, held: 1, shifts, coupled });
      assert.ok(full.length > 80 && released(full) === full.length, `${released(full)} of ${full.length}`);
    }
    // Nothing brings the held blinks once the gaze has come to rest for good.
    assert.deepEqual(draw({ end: 1000, rate: 15, held: 1 }), []);
    const some: readonly IBlink[] = draw({ end: 1000, rate: 15, held: 0.5, shifts });
    assert.ok(released(some) < some.length && released(some) > released(draw({ end: 1000, rate: 15, shifts })));
  });

  test("leaves out the blinks of closed eyes and keeps every blink whole in its window", () => {
    const shut: readonly IBlink[] = draw({ end: 100, rate: 30, closed: (blink) => blink.start < 50 });
    assert.ok(shut.length > 0 && shut.every((blink) => blink.start >= 50));
    const inside: readonly IBlink[] = draw({ start: 20, end: 60, rate: 60 });
    assert.ok(inside.length > 0 && inside.every((blink) => blink.start >= 20 && blink.end <= 60));
  });

  test("refuses a missing seed, two sources at once and a rate that never opens the eyes", () => {
    const eyes: IFaceSource.IEyes = { index: 0, start: 0, end: 10, rate: 15, coupled: false, doubled: 0, held: 0 };
    function kind(source: Partial<IFaceSource>): string | null {
      const result = prepareBlinks({ performer: "a", seed: 1, eyes: [eyes], speech: [], cadences: [], ...source }, [], () => 0);
      return result.success ? null : result.errors[0]!.kind;
    }
    assert.equal(kind({}), null);
    assert.equal(kind({ seed: undefined }), "reference");
    assert.equal(kind({ eyes: [{ ...eyes, rate: 300 }] }), "parameter");
    // Doubles of a rate that alone is possible leave no open eyes either.
    assert.equal(kind({ eyes: [{ ...eyes, rate: 150 }] }), null);
    assert.equal(kind({ eyes: [{ ...eyes, rate: 150, doubled: 1 }] }), "parameter");
    assert.equal(kind({ eyes: [eyes, { ...eyes, index: 1, start: 5 }] }), "conflict");
    assert.equal(kind({ eyes: [{ ...eyes, end: 5 }, { ...eyes, index: 1, start: 5 }] }), null);
    assert.equal(kind({ seed: undefined, eyes: [] }), null);
  });

  test("reads any second in any order", () => {
    const eyes: readonly IFaceSource.IEyes[] = [{ index: 0, start: 0, end: 60, rate: 20, coupled: false, doubled: 0, held: 0 }];
    const closure = prepareBlinks({ performer: "a", seed: "film", eyes, speech: [], cadences: [] }, [], () => 0);
    assert.ok(closure.success);
    const seconds: readonly number[] = Array.from({ length: 6000 }, (_, i) => i / 100);
    const forward: readonly number[] = seconds.map(closure.value);
    assert.ok(forward.some((value) => value > 0.9) && forward.every((value) => value >= 0 && value <= 1));
    assert.deepEqual([...seconds].reverse().map(closure.value).reverse(), forward);
    assert.ok(nclose(closure.value(0), 0));
  });
});
