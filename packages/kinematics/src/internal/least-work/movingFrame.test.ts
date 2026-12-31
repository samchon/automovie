import type { IAutoMovieResolvedFrame, IAutoMovieResolvedFrameDerived } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { GROUND_RIG } from "../test/GROUND_RIG";
import { movingTrack } from "../test/movingTrack";
import { partArm } from "../test/partArm";
import { stateBodies } from "../test/stateBodies";
import { movingFrame } from "./movingFrame";

describe("A frame in which a base states a root", (): void => {
  const NAME = { type: "body", body: "cart" } as const;
  const alone: IAutoMovieResolvedFrameDerived = {
    type: "derived", rule: { type: "base", frame: NAME, without: ["pulls"] }, moment: -1,
    of: [{ type: "fixed", body: 0, link: 0, site: -1, transform: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } }],
    bodies: new Int32Array(0), statements: new Int32Array(0),
  };
  const { staging } = stateBodies({ bodies: [{ rig: GROUND_RIG, fixed: true }], statements: [] });
  const schedule = { seconds: Float64Array.of(0, 2), phases: [], missed: [] };
  const follow = (frame: IAutoMovieResolvedFrame, isKnown: boolean = true) =>
    movingFrame({ staging, schedule, pieces: [], tracks: isKnown ? [movingTrack(alone, { x: 3, y: 0, z: 0 }, { start: 0, end: 2 })] : [] }, frame);

  test("one of a movement without some statements follows that movement", (): void => {
    const place = follow(alone);
    const seen = place.read(1.5, "right");
    assert.ok(typeof seen !== "string");
    assert.deepEqual([seen.at.position, seen.velocity.linear], [{ x: 4.5, y: 0, z: 0 }, { x: 3, y: 0, z: 0 }]);
    assert.deepEqual([...new Set(place.knots)], [0, 2]);
    assert.equal(typeof follow(alone, false).read(1.5, "right"), "string");
  });

  test("a delay without a first body shifts just the track knots", (): void => {
    for (const seconds of [0.25, 0.5]) {
      const delayed: IAutoMovieResolvedFrameDerived = {
        ...alone, rule: { type: "delayed", frame: NAME, seconds }, of: [alone],
      };
      const place = follow(delayed);
      assert.deepEqual([...new Set(place.knots)], [seconds, 2 + seconds]);
      const seen = place.read(1 + seconds, "right");
      assert.ok(typeof seen !== "string");
      assert.deepEqual(seen.at.position, { x: 3, y: 0, z: 0 });
    }
  });

  test("where it was at another moment it is read at that moment", (): void => {
    const held: IAutoMovieResolvedFrameDerived = { ...alone, rule: { type: "held", frame: NAME, at: { type: "instant", id: "last" } }, of: [alone], moment: 1 };
    const seen = follow(held).read(0.5, "right");
    assert.ok(typeof seen !== "string");
    assert.deepEqual([seen.at.position, seen.velocity.linear], [{ x: 6, y: 0, z: 0 }, { x: 0, y: 0, z: 0 }]);
  });
});

describe("A frame on a link that comes off inside of an entry", (): void => {
  test.each([[2, 6], [6, 2]])("its bound follows the body at %d m/s up to there and the link at %d m/s from there on", (root, link) => {
    const { staging, schedule, pieces, frame } = partArm(root, link);
    const place = movingFrame({ staging, schedule, pieces, tracks: [] }, frame);
    assert.ok(place.knots.includes(0.5));
    for (const [start, end, speed] of [[0, 0.5, root], [0.5, 1, link]] as const) {
      const rates = place.rates(start, end);
      assert.ok(rates !== null && rates !== "shorter");
      assert.ok(Math.abs(rates.place[1]! - speed) < 1e-9, `${rates.place[1]} against ${speed} m/s`);
      const seen = place.read((start + end) / 2, "right");
      assert.ok(typeof seen !== "string");
      const { x, y, z } = seen.velocity.linear;
      assert.ok(Math.abs(Math.hypot(x, y, z) - speed) < 1e-9);
    }
    // No entry of the link lasts over the parting, so nothing bounds it there.
    assert.equal(place.rates(0, 1), null);
  });
});
