import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { createContext } from "../motion-measuring/createContext";
import { sourceSolids } from "../motion-measuring/sourceSolids";
import { playStated } from "../test/playStated";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { createBlockRig } from "../test/trial/createBlockRig";
import { findMeetings } from "./findMeetings";
import { findPassages } from "./findPassages";
import { findStatedMeetings } from "./findStatedMeetings";
import { loadLimits } from "./loadLimits";
import { withoutTimes } from "./withoutTimes";

describe("Passage and load intervals across a pickup and release", (): void => {
  const rig = createBlockRig({
    id: "box", half: { x: 0.05, y: 0.05, z: 0.05 }, mass: 1,
    sites: [{ id: "pad", frame: TRIAL_ORIGIN }],
  });
  const at = (id: string) => ({ type: "instant", id } as const);
  const start = 1.201;
  const end = 1.203;
  const during = { type: "interval", from: at("start"), to: null } as const;
  const interval = { start: 0, end: 2 };
  const holding = { start: 1, end: 1.5 };

  function carry(reversed: boolean, together: boolean) {
    const a = { bodies: ["a"] };
    const b = { bodies: ["b"] };
    const place = (x: number) => [x, ...new Array<number>(11).fill(0)];
    return createContext(playStated({
      end: 2, instants: { take: holding.start, drop: holding.end },
      bodies: [
        { id: "a", rig, place: [together ? 0.9375 : 0, 0, 0] },
        { id: "b", rig, place: [1, 0, 0] },
        { id: "cargo", rig: { ...rig, sites: rig.sites!.map((site) => ({ ...site, load: 10, pull: 5 })) },
          place: {
            kind: "place", width: 3, times: Float64Array.of(0, start, end, 2),
            coefficients: Float64Array.from(together ? [...place(0.9375), ...place(0.9375), ...place(0.9375)]
              : [...place(0.5), ...place(0.9375), ...place(0.5)]),
          } },
      ],
      statements: [
        { type: "relation", id: "hold", during: { type: "interval", from: at("take"), to: at("drop") },
          meet: "frames", a: { type: "body", body: "a" }, b: { type: "body", body: "cargo", frame: "pad" } },
        { type: "meeting", id: "pass", during, a: reversed ? b : a, b: reversed ? a : b, law: { type: "pass" } },
      ],
    }), null);
  }

  test("a carried edge introduces both sides of an otherwise unsampled bend", (): void => {
    for (const reversed of [false, true]) {
      const context = carry(reversed, false);
      const meetings = findMeetings(context);
      const { a, b } = meetings[0]!;
      const source = sourceSolids(context, a, b, false, interval);
      assert.ok(source.cuts.includes(start) && source.cuts.includes(end));
      const read = (second: number, side: "left" | "right") => {
        const range = source.read(second, side);
        assert.ok(range.type === "range");
        return range.least;
      };
      assert.ok(Math.abs(read(1, "left") - 0.9) < 1e-12);
      assert.ok(Math.abs(read(1, "right") - 0.4) < 1e-12);
      assert.ok(Math.abs(read(start, "left") - 0.4) < 1e-12);
      assert.ok(Math.abs(read(start, "right") + 0.0375) < 1e-12);
      assert.ok(Math.abs(read(end, "left") + 0.0375) < 1e-12);
      assert.ok(Math.abs(read(end, "right") - 0.4) < 1e-12);
      assert.ok(Math.abs(read(1.5, "right") - 0.9) < 1e-12);
      const passages = findPassages(context, meetings);
      assert.deepEqual(passages.map((one) => [one.a, one.b, one.interval, one.worst]), [
        [0, 1, interval, 0], [1, 2, { start, end }, start],
      ]);
      assert.ok(Math.abs(passages[1]!.least! + 0.0375) < 1e-12);
      assert.deepEqual(findStatedMeetings(context, meetings).map((one) => one.interval), [{ start, end }]);
      const plain = sourceSolids(context, { ...a, carried: false }, { ...b, carried: false }, false, interval);
      assert.ok(!plain.cuts.includes(start) && !plain.cuts.includes(end));
    }
  });

  test("an uninterrupted named overlap exempts the cargo only while it belongs to the group", (): void => {
    const context = carry(false, true);
    const meetings = findMeetings(context);
    assert.deepEqual(findPassages(context, meetings).map((one) => one.interval), [interval, holding]);
    const stated = findStatedMeetings(context, meetings);
    const times = stated.filter(({ bodies }) => bodies.has(2)).map((one) => one.interval);
    assert.deepEqual(times, [holding]);
    const limits = loadLimits(context, 2, times, false);
    assert.deepEqual(limits.map(({ field }) => field), ["load", "pull"]);
    for (const limit of limits)
      assert.deepEqual(withoutTimes(interval, limit.without), [{ start: 0, end: 1 }, { start: 1.5, end: 2 }]);
  });
});
