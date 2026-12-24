import type { IAutoMovieFrameReference, IAutoMovieInstantReference, IAutoMovieStagingGoal, IAutoMovieStagingResult, IAutoMovieStagingStatement } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { TRIAL_LOCATION } from "../test/trial/TRIAL_LOCATION";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { TRIAL_WORLD } from "../test/trial/TRIAL_WORLD";
import { atMoment } from "../test/trial/atMoment";
import { createDrive } from "../test/trial/createDrive";
import { goalOnPlace } from "../test/trial/goalOnPlace";
import { near } from "../test/trial/near";
import { onBody } from "../test/trial/onBody";
import { withTimed } from "../test/trial/withTimed";
import type { IPasses } from "./IPasses";
import type { ITimed } from "./ITimed";
import { layBase } from "./layBase";
import { settleKept } from "./settleKept";

/** A block goes to a frame at a moment. */
const goes = (id: string, body: string, at: string, within: IAutoMovieFrameReference): IAutoMovieStagingGoal => {
  const goal: IAutoMovieStagingGoal = goalOnPlace(id, atMoment(at), onBody(body), { x: 0, y: 0, z: 0 });
  return goal.aim.type === "frame" ? { ...goal, aim: { ...goal.aim, in: within } } : goal;
};
const stays = (body: string, at: IAutoMovieInstantReference): IAutoMovieFrameReference => ({ type: "held", frame: onBody(body), at });

const FIRST: number = 4;

/** The drive with some statements, and its values of later moments as numbers. */
function settle(added: readonly IAutoMovieStagingStatement[], begin: number = -Infinity) {
  return withTimed(createDrive(added), (timed) => {
    const told: IPasses.IFinding[] = [];
    const heard: ITimed = { ...timed, passes: { ...timed.passes, tell: (finding) => told.push(finding) } };
    const settled: ITimed = valueOf(settleKept(heard, valueOf(layBase(heard)), begin));
    const frame = settled.staging.statements[FIRST]!.frames[0]!;
    return {
      isSame: settled === heard,
      told: told.map(({ kind }) => kind),
      place: frame.type === "fixed" && frame.body === -1 ? frame.transform.position : null,
      values: settled.reads.statements[FIRST]!.values.length,
      before: heard.reads.statements[FIRST]!.values.length,
    };
  });
}

describe("A value that is kept from a later moment", (): void => {
  const { distance } = TRIAL_SETTING.tolerance;

  test("it is a number before the first step, solved from what decides it there", (): void => {
    // The box goes at the half to where the crate will be at the end.
    const { place, told, values, before } = settle([
      goes("follows", "box", "half", stays("crate", atMoment("end"))),
      goalOnPlace("arrives", atMoment("end"), onBody("crate"), { x: -2, y: 0.5, z: 1 }),
    ]);
    assert.ok(place !== null);
    near(place.x, -2, distance, "across");
    near(place.y, 0.5, distance, "upright");
    near(place.z, 1, distance, "along");
    assert.deepEqual([told, before, values], [[], 1, 0]);
  });

  test("one that a way decides is where the way is then", (): void => {
    const { place } = settle([goes("follows", "box", "half", stays("cart", atMoment("end")))]);
    assert.ok(place !== null);
    near(place.z, 4, distance, "the end of the way");
  });

  test("one that needs another later value finds that first", (): void => {
    const { place } = settle([
      goes("follows", "box", "begin", stays("crate", atMoment("half"))),
      goes("waits", "crate", "half", stays("cart", atMoment("end"))),
    ]);
    assert.ok(place !== null);
    near(place.z, 4, distance, "where the cart ends");
  });

  test("what is kept from an earlier moment or lies in the finished time stays as it is", (): void => {
    assert.ok(settle([goes("follows", "box", "half", stays("cart", atMoment("begin")))]).isSame);
    assert.ok(settle([goes("follows", "box", "begin", stays("cart", atMoment("half")))], 2).isSame);
  });

  test("a moment that never comes gives the value at the begin of the statement, and that is told", (): void => {
    const never: IAutoMovieStagingStatement = {
      type: "instant", id: "never", location: TRIAL_LOCATION,
      at: { type: "event", that: { type: "within", within: { least: 9 }, measure: { type: "distance", from: TRIAL_WORLD, to: onBody("cart") } } },
    };
    const { place, told } = settle([goes("follows", "box", "half", stays("cart", atMoment("never"))), never]);
    assert.ok(place !== null);
    near(place.z, 2, distance, "the middle of an even way");
    assert.deepEqual(told, ["undecided"]);
  });
});

function valueOf<Value>(result: IAutoMovieStagingResult<Value, unknown>): Value {
  assert.ok(result.success, result.success ? "" : JSON.stringify(result.errors.map(({ segments, reason }) => ({ segments, reason }))));
  return result.value;
}
