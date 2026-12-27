import type { IAutoMovieStagedCurve } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieKinematicsPathTiming } from "../../services/AutoMovieKinematicsPathTiming";
import { lineCurve } from "../curve-writing/lineCurve";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { TRIAL_WORLD } from "../test/trial/TRIAL_WORLD";
import { acceptStaged } from "../test/acceptStaged";
import { evaluateStagedCurve } from "../test/evaluateStagedCurve";
import { atMoment } from "../test/trial/atMoment";
import { createBlockRig } from "../test/trial/createBlockRig";
import { momentAt } from "../test/trial/momentAt";
import { near } from "../test/trial/near";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";
import { spanOf } from "../test/trial/spanOf";
import { withTimed } from "../test/trial/withTimed";
import { playWay } from "../way-playing/playWay";
import { stretchTiming } from "./stretchTiming";

type Asked = Partial<AutoMovieKinematicsPathTiming.IProps>;

/** Time a drone over 6 m, whose limits are those of the length. */
const time = (asked: Asked) => AutoMovieKinematicsPathTiming.time({
  along: [{ curve: lineCurve("place", 0, 1, [0, 0, 0], [6, 0, 0]), speed: 2, acceleration: 1, braking: 3, jerk: null, limit: null }],
  pace: { type: "fastest" }, start: 0, end: 0, duration: null, marks: [], rests: [], tolerance: 1e-4, ...asked,
});

/** A bend whose fastest course has another speed at each place. */
const bend: IAutoMovieStagedCurve = {
  kind: "place", width: 3, times: Float64Array.of(0, 1), coefficients: Float64Array.of(0, 4, 0, 0, 0, 0, 0, 0, 0, 0, 6, -4),
};

describe("The least timing of a way that rests at both ends", (): void => {
  const ways: readonly (readonly [string, Asked])[] = [
    ["a straight way", {}],
    ["a way with a stop at a corner", { rests: [{ at: 0.3, seconds: 0 }] }],
    ["a bend", { along: [{ curve: bend, speed: 2, acceleration: 1, braking: 1, jerk: null, limit: null }] }],
    ["a bend with a bounded change of acceleration", { along: [{ curve: bend, speed: 2, acceleration: 1, braking: 1, jerk: 4, limit: null }] }],
    ["an eased way", { pace: { type: "eased", peak: 0.3 } }],
  ];
  for (const [name, asked] of ways)
    test(`${name} played slower is what a longer time asks for`, (): void => {
      const least = acceptStaged(time(asked));
      assert.equal(least.scales, true);
      for (const factor of [1.01, 4]) {
        const duration: number = factor * least.duration;
        const [slow, solved] = [stretchTiming(least, duration), acceptStaged(time({ ...asked, duration }))];
        assert.deepEqual([slow.duration, slow.least, slow.most, slow.tight], [duration, solved.least, solved.most, solved.tight]);
        for (let part: number = 0; part <= 20; ++part)
          for (const order of [0, 1] as const) {
            const [one, other] = [slow, solved].map(({ progress }) => evaluateStagedCurve(progress, (duration * part) / 20, order)[0]!);
            near(one!, other!, 1e-9, `derivative ${order} at ${part} of 20`);
          }
      }
    });

  test("does not scale where a speed, a pause or a mark is stated", (): void => {
    const others: readonly Asked[] = [
      { end: 0.1 }, { start: 0.1 }, { rests: [{ at: 0.5, seconds: 1 }] }, { marks: [{ at: 0.5, second: 4, rate: null }] },
    ];
    // A fastest pace keeps the mark and tells that it does not agree with it.
    for (const asked of others) assert.notEqual(time(asked).value!.scales, true, JSON.stringify(asked));
  });
});

test("a way that lasts longer than its least time is played without another solve", (): void => {
  const cart = createBlockRig({ id: "cart", half: { x: 0.1, y: 0.1, z: 0.1 }, mass: 1, sites: [] });
  withTimed({
    ...TRIAL_SETTING, id: "drive", end: atMoment("end"), bodies: [placeBody("cart", cart, {}, true)],
    statements: [
      momentAt("begin", 1), momentAt("end", 5),
      {
        type: "path", id: "way", during: spanOf(atMoment("begin"), atMoment("end")), pace: { type: "fastest", speed: 4, acceleration: 2 },
        course: { type: "points", frame: onBody("cart"), in: TRIAL_WORLD, attitude: { type: "free" }, points: [{ place: { x: 0, y: 0, z: 0 } }, { place: { x: 0, y: 0, z: 2 } }] },
      },
    ],
  }, (timed) => {
    const { passes, staging, schedule: { seconds }, ways } = timed;
    const played = acceptStaged(playWay({ passes: { ...passes, timeWay: () => assert.fail("It was timed again.") }, staging, seconds, way: ways[0]!.way }));
    // The least time is 2 s, so all of it goes half as fast: 1 m/s in the middle.
    near(evaluateStagedCurve(played.place, 3, 0)[2]!, 1, 1e-9, "metres half way");
    near(evaluateStagedCurve(played.place, 3, 1)[2]!, 1, 1e-9, "metres per second there");
  });
});
