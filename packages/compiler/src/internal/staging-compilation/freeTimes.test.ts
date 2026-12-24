import type { IAutoMovieStaging, IAutoMovieStagingResult } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieCompilerRecording } from "../../services/AutoMovieCompilerRecording";
import { createDatabase } from "../records/createDatabase";
import { read } from "../test/read";
import { atMoment } from "../test/trial/atMoment";
import { createBlockRig } from "../test/trial/createBlockRig";
import { momentAt } from "../test/trial/momentAt";
import { near } from "../test/trial/near";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";
import { spanOf } from "../test/trial/spanOf";
import { TRIAL_LOCATION } from "../test/trial/TRIAL_LOCATION";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { TRIAL_WORLD } from "../test/trial/TRIAL_WORLD";
import { freeTimes } from "./freeTimes";
import { layWays } from "./layWays";
import { readDeclaration } from "./readDeclaration";
import { registerPasses } from "./registerPasses";
import { setTimes } from "./setTimes";

const valueOf = <Value>(result: IAutoMovieStagingResult<Value, unknown>): Value => {
  assert.ok(result.success, result.success ? "" : JSON.stringify(result.errors.map(({ segments, reason }) => ({ segments, reason }))));
  return result.value;
};

/**
 * A moment two seconds behind the first one, which comes at 1 s, and at most some seconds behind
 * the begin. Beside them a cart sets off from rest and passes its last point at 1 m/s.
 */
const stage = (most: number): IAutoMovieStaging => ({
  ...TRIAL_SETTING, id: "contradicts", end: atMoment("end"),
  bodies: [placeBody("cart", createBlockRig({ id: "cart", half: { x: 0.1, y: 0.1, z: 0.1 }, mass: 2, sites: [] }), {}, true)],
  statements: [
    momentAt("begin", 0), momentAt("end", 60), momentAt("soon", 1),
    {
      type: "instant", id: "late", location: TRIAL_LOCATION,
      bounds: [{ after: atMoment("soon"), least: 2 }, { after: atMoment("begin"), most }],
    },
    { type: "instant", id: "comes", location: TRIAL_LOCATION, bounds: [{ after: atMoment("begin"), least: 0, prefers: 50 }] },
    {
      type: "path", id: "drives", location: TRIAL_LOCATION, during: spanOf(atMoment("begin"), atMoment("comes")), pace: { type: "eased" },
      course: {
        type: "points", frame: onBody("cart"), in: TRIAL_WORLD, attitude: { type: "free" },
        points: [{ place: { x: 0, y: 0, z: 0 } }, { place: { x: 0, y: 0, z: 3 }, velocity: { x: 0, y: 0, z: 1 } }],
      },
    },
  ],
});

/** Set the times, and read the seconds at which the late moment and the cart come. */
const settle = (most: number) => {
  const db = createDatabase();
  const register = registerPasses(AutoMovieCompilerRecording.create({ registry: db }));
  const answer = read(db, (context) => {
    const passes = register(context);
    const declared = valueOf(
      readDeclaration({ passes, staging: stage(most), rig: () => { throw new Error("Every body states its rig in place."); } }),
    );
    const laid = valueOf(layWays({ passes, ...declared }));
    const { timed, ways, findings, rings } = valueOf(
      freeTimes({
        staging: declared.staging,
        ways: laid,
        solve: (some, keys) =>
          setTimes({ passes, ...declared, ways: some, keys, state: { durations: [], limits: new Map(), wanted: [] } }),
      }),
    );
    const { durations } = declared.staging;
    const comes: number = durations.find(({ prefers }) => prefers === 50)!.to;
    const late: number = durations.find(({ least }) => least === 2)!.to;
    return {
      late: timed.schedule.seconds[late]!,
      comes: timed.schedule.seconds[comes]!,
      isKept: ways.length === laid.length && ways.every((way, number) => way === laid[number]),
      kinds: findings.map(({ kind }) => kind),
      rings,
    };
  });
  db.close();
  return answer;
};

describe("Stated seconds that exclude each other", (): void => {
  test("they are played with one finding, and every way keeps its limits", (): void => {
    const sound = settle(4);
    assert.deepEqual([sound.rings, sound.kinds, sound.isKept], [0, [], true]);
    near(sound.late, 3, 1e-9, "The late moment without a contradiction");
    assert.ok(sound.comes < 50, `The speed at the end bounds the time of the way, and it came at ${sound.comes} s.`);

    const torn = settle(2);
    assert.deepEqual([torn.rings, torn.kinds, torn.isKept], [1, ["conflict"], true]);
    // The bound that is stated last gives way.
    near(torn.late, 3, 1e-9, "The late moment with a contradiction");
    near(torn.comes, sound.comes, 1e-9, "The cart, which has no part in the contradiction");
  });
});
