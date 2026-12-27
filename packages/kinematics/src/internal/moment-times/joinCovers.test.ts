import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieKinematicsMeetingTime } from "../../services/AutoMovieKinematicsMeetingTime";
import { acceptStaged } from "../test/acceptStaged";
import { missStaged } from "../test/missStaged";
import { joinCovers } from "./joinCovers";

const free: AutoMovieKinematicsMeetingTime.IGoer = {
  at: { x: 0, y: 0, z: 0 }, leaves: 2, start: 0, speed: null,
  acceleration: null, braking: null, detour: 1, wants: null,
};

test("a waiting peer contributes nothing and a departed peer must attain the end speed", () => {
  const peer = { ...free, acceleration: 1 };
  for (const goers of [[free, peer], [peer, free]]) {
    assert.equal(joinCovers(goers, 1, 1), 0);
    assert.equal(joinCovers(goers, 2, 1), Infinity);
    assert.equal(joinCovers(goers, 2.5, 1), -Infinity);
    assert.equal(joinCovers(goers, 3, 1), Infinity);
  }
});

test("unlimited travel uses the departure reading once and reports its input index", () => {
  const peer = { ...free, leaves: 0, speed: 1 };
  for (const goers of [[peer, free], [free, peer]])
    for (const start of [0, 2]) {
      const at = { x: 4, y: 0, z: 0 };
      const seconds: number[] = [];
      const answer = missStaged(AutoMovieKinematicsMeetingTime.find({
        goers, interval: { start, end: 2 }, step: 3, tolerance: 0,
        target: (second) => {
          seconds.push(second);
          return { success: true, value: { at, recedes: 0 } };
        },
      }));
      assert.deepEqual(seconds, start === 2 ? [2] : [0, 2]);
      assert.equal(answer.value?.second, 2);
      assert.equal(answer.value?.at, at);
      assert.deepEqual(answer.errors.map(({ kind, value }) => [kind, value]), [
        ["missing", goers.indexOf(free)],
      ]);
    }
});

test("a coarse step cannot interpolate through an unattainable arrival speed", () => {
  const first = { ...free, leaves: 0, speed: 2 };
  const other = { ...first, acceleration: 1 };
  for (const goers of [[first, other], [other, first]])
    for (const step of [1, 0.25]) {
      const meeting = acceptStaged(AutoMovieKinematicsMeetingTime.find({
        goers, interval: { start: 0, end: 2 }, step, tolerance: 0,
        target: (second) => ({
          success: true, value: { at: { x: 0.3 + second, y: 0, z: 0 }, recedes: 1 },
        }),
      }));
      assert.equal(meeting.second, 1);
    }
});
