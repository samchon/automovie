import type { IAutoMovieStaging, IAutoMovieStagingStatement } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { playFirstLeg } from "../test/playFirstLeg";
import { atMoment } from "../test/trial/atMoment";
import { createDrive } from "../test/trial/createDrive";
import { createReachRig } from "../test/trial/createReachRig";
import { near } from "../test/trial/near";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";
import { spanOf } from "../test/trial/spanOf";
import { TRIAL_LOCATION } from "../test/trial/TRIAL_LOCATION";
import { TRIAL_WORLD } from "../test/trial/TRIAL_WORLD";
import type { ILeg } from "./ILeg";
import { addressKey } from "./addressKey";
import { markLocks } from "./markLocks";
import { momentKeys } from "./momentKeys";
import { nextLocks } from "./nextLocks";
import { openedLocks } from "./openedLocks";

/** A hinge of an arm is locked while a cart, which drives 4 m in 4 s, is beyond the middle of its way. */
const LOCK: IAutoMovieStagingStatement = {
  type: "lock", id: "jams", location: TRIAL_LOCATION, during: spanOf(atMoment("begin"), atMoment("end")),
  coordinates: [{ body: "arm", of: "h0", axis: "turn" }],
  while: {
    type: "within", within: { least: 2 },
    measure: { type: "distance", from: TRIAL_WORLD, to: onBody("cart"), along: { x: 0, y: 0, z: 1 } },
  },
};
const drive: IAutoMovieStaging = createDrive([LOCK]);
const played = playFirstLeg({ ...drive, bodies: [...drive.bodies, placeBody("arm", createReachRig("arm", ["y", "y"], 1, 0), {}, true)] });
const lock: string = addressKey(played.staging.statements.at(-1)!.address);
const change = (second: number, holds: boolean, stays: boolean = false): ILeg["locks"][number] => ({ lock, second, holds, stays });
const ask = (second: number, finished: number, locks: ILeg["locks"]) =>
  nextLocks({ ...played, motion: () => played.motion, leg: { second, locks }, finished: Float64Array.from(played.staging.bodies, () => finished) });

describe("A lock that holds only while something is true", (): void => {
  test("it begins to hold where its condition is met, and nothing is said of what is not finished", (): void => {
    const { changes, findings } = ask(0, 4, []);
    assert.deepEqual([changes.map(({ holds, stays }) => [holds, stays]), findings], [[[true, false]], []]);
    near(changes[0]!.second, 2, 0.005, "the middle of the way");
    assert.deepEqual(ask(0, 1, []).changes, []);
  });

  test("while it holds, the end of that is looked for", (): void => {
    assert.deepEqual(ask(2, 4, [change(2, true)]).changes, []);
    // The condition is not met at 1 s, so one that is said to hold there lets go at once.
    assert.deepEqual(ask(1, 4, [change(1, true)]).changes, [change(1, false)]);
  });

  test("one that changes two times in a row at once holds from there on, and that is told", (): void => {
    const before: ILeg["locks"] = [change(3, true), change(3, false)];
    const { changes, findings } = ask(3, 4, before);
    assert.deepEqual(changes, [change(3, true, true)]);
    assert.deepEqual(findings.map(({ finding: { kind, segments } }) => [kind, segments]), [["undecided", ["statements", 4, "while"]]]);
    assert.deepEqual(ask(3, 4, [...before, ...changes]).changes, []);
  });

  test("it holds in the seconds between its changes, and the last one is open", (): void => {
    const number: number = played.staging.statements.length - 1;
    assert.deepEqual([...openedLocks(played.staging, [change(1, true), change(2, false), change(3, true)])], [
      [number, [{ start: 1, end: 2 }, { start: 3, end: Infinity }]],
    ]);
    assert.equal(openedLocks(played.staging, []).size, 0);
  });

  test("each change is a moment that has passed, with a name of its own", (): void => {
    const begin: string = momentKeys(played.staging)[0]!;
    const leg: ILeg = { second: 2, by: null, decided: [], passed: new Map([[begin, 0]]), curved: new Map(), locks: [change(1, true), change(2, false)] };
    const marked = markLocks(played.staging, leg);
    const keys = momentKeys(marked.staging);
    assert.equal(marked.staging.moments.length, played.staging.moments.length + 2);
    assert.equal(new Set(keys).size, keys.length);
    assert.deepEqual(keys.slice(-2).map((key) => marked.leg.passed.get(key)), [1, 2]);
    assert.equal(marked.leg.by, keys.at(-1));
    assert.equal(markLocks(played.staging, { ...leg, by: "event" }).leg.by, "event");
  });
});
