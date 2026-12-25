import type {
  IAutoMovieStaging,
  IAutoMovieStagingStatement,
} from "@automovie/interface";
import {
  AutoMovieKinematicsStagingNaming,
  type AutoMovieKinematicsStepPlaying,
} from "@automovie/kinematics";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { playFirstLeg } from "../test/playFirstLeg";
import { TRIAL_WORLD } from "../test/trial/TRIAL_WORLD";
import { atMoment } from "../test/trial/atMoment";
import { createDrive } from "../test/trial/createDrive";
import { createReachRig } from "../test/trial/createReachRig";
import { near } from "../test/trial/near";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";
import { spanOf } from "../test/trial/spanOf";
import { markLocks } from "./markLocks";
import { nextLocks } from "./nextLocks";

/** A hinge of an arm is locked while a cart, which drives 4 m in 4 s, is beyond the middle of its way. */
const LOCK: IAutoMovieStagingStatement = {
  type: "lock", id: "jams", during: spanOf(atMoment("begin"), atMoment("end")),
  coordinates: [{ body: "arm", of: "h0", axis: "turn" }],
  while: {
    type: "within", within: { least: 2 },
    measure: { type: "distance", from: TRIAL_WORLD, to: onBody("cart"), along: { x: 0, y: 0, z: 1 } },
  },
};
const drive: IAutoMovieStaging = createDrive([LOCK]);
const played = playFirstLeg({ ...drive, bodies: [...drive.bodies, placeBody("arm", createReachRig("arm", ["y", "y"], 1, 0), {}, true)] });
const lock: string = AutoMovieKinematicsStagingNaming.nameAddress(played.staging.statements.at(-1)!.address);
const change = (second: number, holds: boolean, stays: boolean = false): AutoMovieKinematicsStepPlaying.ILeg["locks"][number] => ({ lock, second, holds, stays });
const ask = (second: number, finished: number, locks: AutoMovieKinematicsStepPlaying.ILeg["locks"]) =>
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
    const before: AutoMovieKinematicsStepPlaying.ILeg["locks"] = [change(3, true), change(3, false)];
    const { changes, findings } = ask(3, 4, before);
    assert.deepEqual(changes, [change(3, true, true)]);
    assert.deepEqual(findings.map(({ finding: { kind, segments } }) => [kind, segments]), [["undecided", ["statements", 4, "while"]]]);
    assert.deepEqual(ask(3, 4, [...before, ...changes]).changes, []);
  });

  test("each change is a moment that has passed, with a name of its own", (): void => {
    const begin: string = AutoMovieKinematicsStagingNaming.nameMoments(played.staging)[0]!;
    const leg: AutoMovieKinematicsStepPlaying.ILeg = { second: 2, by: null, decided: [], passed: new Map([[begin, 0]]), curved: new Map(), locks: [change(1, true), change(2, false)] };
    const marked = markLocks(played.staging, leg);
    const keys = AutoMovieKinematicsStagingNaming.nameMoments(marked.staging);
    assert.equal(marked.staging.moments.length, played.staging.moments.length + 2);
    assert.equal(new Set(keys).size, keys.length);
    assert.deepEqual(keys.slice(-2).map((key) => marked.leg.passed.get(key)), [1, 2]);
    assert.equal(marked.leg.by, keys.at(-1));
    assert.equal(markLocks(played.staging, { ...leg, by: "event" }).leg.by, "event");
  });

  test("finds genuine entry then later nearest release through tolerance, respects finished cut, and reports undecided window while holding (Item 14)", (): void => {
    // Cart drives out z = 0 -> 4 over [0, 2] then returns z = 4 -> 0 over [2, 4].
    // Condition `z >= 2` enters around t = 1 s and releases via `nearest` around t = 3 s.
    const roundTrip: IAutoMovieStaging = {
      ...drive,
      id: "round-trip-lock",
      bodies: [...drive.bodies, placeBody("arm", createReachRig("arm", ["y", "y"], 1, 0), {}, true)],
      statements: [
        { type: "instant", id: "begin", at: { type: "second", second: 0 } },
        { type: "instant", id: "turn", at: { type: "second", second: 2 } },
        { type: "instant", id: "end", at: { type: "second", second: 4 } },
        {
          type: "path",
          id: "there-and-back",
          during: spanOf(atMoment("begin"), atMoment("end")),
          pace: { type: "eased" },
          course: {
            type: "points",
            frame: onBody("cart"),
            in: TRIAL_WORLD,
            points: [
              { place: { x: 0, y: 0, z: 0 } },
              { place: { x: 0, y: 0, z: 4 }, at: atMoment("turn") },
              { place: { x: 0, y: 0, z: 0 } },
            ],
            attitude: { type: "free" },
          },
        },
        LOCK,
      ],
    };
    const trip = playFirstLeg(roundTrip);
    const tripLock: string = AutoMovieKinematicsStagingNaming.nameAddress(trip.staging.statements.at(-1)!.address);
    const askTrip = (second: number, finished: number, locks: AutoMovieKinematicsStepPlaying.ILeg["locks"]) =>
      nextLocks({
        ...trip,
        motion: () => trip.motion,
        leg: { second, locks },
        finished: Float64Array.from(trip.staging.bodies, () => finished),
      });

    // 1. Genuine entry around t = 1 s.
    const entered = askTrip(0, 4, []);
    assert.equal(entered.findings.length, 0);
    assert.equal(entered.changes.length, 1);
    assert.deepEqual([entered.changes[0]!.holds, entered.changes[0]!.stays], [true, false]);
    near(entered.changes[0]!.second, 1, 0.02, "entry crossing");

    // 2. While holding from entry, does NOT immediately release at entry boundary (tolerance guard);
    //    instead finds the later `nearest` release around t = 3 s!
    const entrySecond: number = entered.changes[0]!.second;
    const heldLock: AutoMovieKinematicsStepPlaying.ILeg["locks"] = [
      { lock: tripLock, second: entrySecond, holds: true, stays: false },
    ];
    const released = askTrip(entrySecond, 4, heldLock);
    assert.equal(released.findings.length, 0);
    assert.equal(released.changes.length, 1);
    assert.deepEqual([released.changes[0]!.holds, released.changes[0]!.stays], [false, false]);
    near(released.changes[0]!.second, 3, 0.02, "later nearest release");
    assert.ok(released.changes[0]!.second > entrySecond + 1.5);

    // 3. Finished cut before release (`finished = 2.5`) reports no release change yet.
    assert.deepEqual(askTrip(entrySecond, 2.5, heldLock).changes, []);

    // 4. Undecided window while holding: referencing a missing body's measure leaves condition undecided and says "holds on".
    const undecidedLock: IAutoMovieStagingStatement = {
      type: "lock",
      id: "uncertain",
      during: spanOf(atMoment("begin"), atMoment("end")),
      coordinates: [{ body: "arm", of: "h0", axis: "turn" }],
      while: {
        type: "within",
        within: { least: 0.5 },
        measure: { type: "distance", from: TRIAL_WORLD, to: onBody("cart", "missing-site"), along: { x: 0, y: 0, z: 1 } },
      },
    };
    const uncertainStage: IAutoMovieStaging = {
      ...roundTrip,
      id: "uncertain-lock",
      statements: [...roundTrip.statements.slice(0, -1), undecidedLock],
    };
    const uncertain = playFirstLeg(uncertainStage);
    const uncertainName: string = AutoMovieKinematicsStagingNaming.nameAddress(uncertain.staging.statements.at(-1)!.address);
    const whileHolding = nextLocks({
      ...uncertain,
      motion: () => uncertain.motion,
      leg: { second: 0, locks: [{ lock: uncertainName, second: 0, holds: true, stays: false }] },
      finished: Float64Array.from(uncertain.staging.bodies, () => 4),
    });
    assert.equal(whileHolding.changes.length, 0);
    assert.ok(whileHolding.findings.some(({ finding }) => finding.kind === "undecided" && finding.reason.includes("holds on")));
  });
});
