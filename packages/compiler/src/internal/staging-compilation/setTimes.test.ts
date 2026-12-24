import type { IAutoMovieStaging, IAutoMovieStagingResult, IAutoMovieStagingStatement } from "@automovie/interface";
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
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { TRIAL_WORLD } from "../test/trial/TRIAL_WORLD";
import { layWays } from "./layWays";
import { readDeclaration } from "./readDeclaration";
import { registerPasses } from "./registerPasses";
import { setTimes } from "./setTimes";

const valueOf = <Value>(result: IAutoMovieStagingResult<Value, unknown>): Value => {
  assert.ok(result.success, result.success ? "" : JSON.stringify(result.errors.map(({ segments, reason }) => ({ segments, reason }))));
  return result.value;
};

/** A cart that sets off from rest and passes its last point at 1 m/s. */
const drive = (id: string, x: number, length: number, end: string): IAutoMovieStagingStatement => ({
  type: "path", id: `${id}-drives`, location: TRIAL_LOCATION, during: spanOf(atMoment("begin"), atMoment(end)), pace: { type: "eased" },
  course: {
    type: "points", frame: onBody(id), in: TRIAL_WORLD, attitude: { type: "free" },
    points: [{ place: { x, y: 0, z: 0 } }, { place: { x, y: 0, z: length }, velocity: { x: 0, y: 0, z: 1 } }],
  },
});

/** The free cart comes when its speed lets it. The other one has a stated second, and is there or not. */
const stage = (soon: readonly [length: number, second: number] | null): IAutoMovieStaging => {
  const cart = (id: string, x: number) =>
    placeBody(
      id,
      createBlockRig({ id, half: { x: 0.1, y: 0.1, z: 0.1 }, mass: 2, sites: [] }),
      { place: { position: { x, y: 0, z: 0 }, rotation: TRIAL_ORIGIN.rotation } },
      true,
    );
  return {
    ...TRIAL_SETTING, id: "arrives", end: atMoment("end"),
    bodies: [cart("free", 0), ...(soon === null ? [] : [cart("bound", 5)])],
    statements: [
      momentAt("begin", 0), momentAt("end", 60),
      {
        type: "instant", id: "comes", location: TRIAL_LOCATION,
        bounds: [{ after: atMoment("begin"), least: 0, prefers: 50 }],
      },
      drive("free", 0, 3, "comes"),
      ...(soon === null ? [] : [momentAt("soon", soon[1]), drive("bound", 5, soon[0], "soon")]),
    ],
  };
};

/** The second at which the free cart comes. */
const comes = (staging: IAutoMovieStaging): number => {
  const db = createDatabase();
  const register = registerPasses(AutoMovieCompilerRecording.create({ registry: db }));
  const second: number = read(db, (context) => {
    const passes = register(context);
    const declared = valueOf(readDeclaration({ passes, staging, rig: () => { throw new Error("Every body states its rig in place."); } }));
    const ways = valueOf(layWays({ passes, ...declared }));
    const timed = valueOf(setTimes({ passes, ...declared, ways, state: { durations: [], limits: new Map(), wanted: [] } }));
    const { to } = declared.staging.durations.find(({ prefers }) => prefers === 50)!;
    return timed.schedule.seconds[to]!;
  });
  db.close();
  return second;
};

describe("The latest second that a speed at the end of a way allows", (): void => {
  test("one way that must lose its speed takes it from no other", (): void => {
    const alone: number = comes(stage(null));
    assert.ok(alone < 50, `The speed bounds the time, and the cart came at ${alone} s.`);
    // One metre in 20 s can not end at 1 m/s without a halt or a way back.
    near(comes(stage([1, 20])), alone, 1e-9, "The free cart beside one that is too slow");
  });
});
