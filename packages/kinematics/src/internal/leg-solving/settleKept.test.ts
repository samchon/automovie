import type {
  IAutoMovieFrameReference,
  IAutoMovieInstantReference,
  IAutoMovieStagingGoal,
  IAutoMovieStagingResult,
  IAutoMovieStagingStatement,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { readPose } from "../frame-moving/readPose";
import { layBase } from "../root-carrying/layBase";
import { playInLegs } from "../test/playInLegs";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { TRIAL_WORLD } from "../test/trial/TRIAL_WORLD";
import { atMoment } from "../test/trial/atMoment";
import { createBlockRig } from "../test/trial/createBlockRig";
import { createDrive } from "../test/trial/createDrive";
import { createReachRig } from "../test/trial/createReachRig";
import { goalOnPlace } from "../test/trial/goalOnPlace";
import { momentAt } from "../test/trial/momentAt";
import { near } from "../test/trial/near";
import { offsetFrom } from "../test/trial/offsetFrom";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";
import { timeStaging } from "../test/trial/timeStaging";
import { withTimed } from "../test/trial/withTimed";
import type { IPasses } from "./IPasses";
import type { ITimed } from "./ITimed";
import { orderRequests } from "./orderRequests";
import { playSteps } from "./playSteps";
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
    const settled: ITimed = settleKept(heard, valueOf(layBase(heard)), begin);
    const frame = settled.staging.statements[FIRST]!.frames[0]!;
    const writer = settled.staging.statements[FIRST + 1]?.frames[0];
    return {
      isSame: settled === heard,
      told: told.map(({ kind }) => kind),
      place: frame.type === "fixed" && frame.body === -1 ? frame.transform.position : null,
      values: settled.reads.statements[FIRST]!.values.length,
      before: heard.reads.statements[FIRST]!.values.length,
      writerPlace: writer?.type === "fixed" && writer.body === -1 ? writer.transform.position : null,
      writerValues: settled.reads.statements[FIRST + 1]?.values.length,
    };
  });
}

describe("A value that is kept from a later moment", (): void => {
  const { distance } = TRIAL_SETTING.tolerance;

  test.each([-1, 1])("a cut retains the approach to a moving frame but cancels its future target, direction %d", (sign) => {
    const target = offsetFrom(stays("block", atMoment("../there")), { x: 0, y: -0.1, z: 0 });
    const reach = goalOnPlace("reach", atMoment("../early"), onBody("arm", "tip"), TRIAL_ORIGIN.position);
    assert.ok(reach.aim.type === "frame");
    const goal = { ...reach, aim: { ...reach.aim, in: target }, approach: { from: atMoment("../begin") } };
    const play = (cut: boolean) => playInLegs({
      ...TRIAL_SETTING, id: "break", gravity: TRIAL_ORIGIN.position, end: atMoment("end"),
      bodies: [
        placeBody("arm", createReachRig("arm", ["y"], 1, 0), {}, true),
        placeBody("block", createBlockRig({
          id: "block", mass: 1, half: { x: 0.02, y: 0.02, z: 0.02 }, sites: [],
        }), {
          place: { ...TRIAL_ORIGIN, position: { x: 0, y: 0.1, z: Math.sqrt(0.75) - 0.2 } },
          velocity: { linear: { x: sign * 0.5, y: 0, z: 0.2 } },
        }),
      ],
      statements: [
        momentAt("begin", 0), momentAt("stop", 0.125), momentAt("early", 0.5),
        momentAt("there", 1), momentAt("end", 2),
        { type: "group", id: "attempt", ...(cut && { until: atMoment("stop") }), statements: [goal] },
      ],
    });
    const whole = play(false);
    const stopped = play(true);
    const read = ({ timed, played }: typeof whole, second: number, side: "left" | "right") =>
      valueOf(readPose({
        passes: timed.passes, staging: timed.staging, pieces: played.movement.pieces, bodies: [0, 1], second, side,
      })).bodies;
    assert.deepEqual(whole.played.checked.violations, []);
    assert.deepEqual(stopped.played.checked.violations, []);
    assert.equal(stopped.legs[1]!.second, 0.125);
    for (const side of ["left", "right"] as const) {
      for (const second of [0.0625, 0.125]) {
        const before = read(whole, second, side)[0]!;
        const after = read(stopped, second, side)[0]!;
        assert.ok(sign * before.rates![0]! > 0);
        near(after.values[0]!, before.values[0]!, 1e-9, "the cut keeps the initiated turn");
        near(after.rates![0]!, before.rates![0]!, 1e-9, "the cut keeps the initiated rate");
      }
      near(read(whole, 0.5, side)[0]!.values[0]!, sign * 30, TRIAL_SETTING.tolerance.angle, "uncut arrival");
      for (const run of [whole, stopped]) {
        const { position } = read(run, 1, side)[1]!.root;
        near(position.x, sign * 0.5, distance, "independent flight across");
        near(position.z, Math.sqrt(0.75), distance, "independent flight along");
      }
    }
    const end = read(stopped, 2, "left")[0]!;
    assert.ok(sign * end.values[0]! > 0 && sign * end.values[0]! < 30 - TRIAL_SETTING.tolerance.angle);
    near(end.rates![0]!, 0, 1e-9, "the cancelled arm comes to rest");
  });

  test.each([[1, 1], [1.25, -1]] as const)(
    "a goal reads the completed free flight inside its offset at %s seconds, direction %s",
    (second, sign): void => {
      const target = offsetFrom(stays("block", atMoment("there")), { x: 0, y: -0.1, z: 0 });
      const goal = goalOnPlace("reach", atMoment("early"), onBody("arm", "tip"), TRIAL_ORIGIN.position);
      assert.ok(goal.aim.type === "frame");
      // No later goal orders these two bodies. The held reference alone has
      // to put the flight ahead of the arm, despite their declaration order.
      const timed = timeStaging({
        ...TRIAL_SETTING, id: "ahead", gravity: TRIAL_ORIGIN.position, end: atMoment("end"),
        bodies: [
          placeBody("arm", createReachRig("arm", ["y"], 1, 0), {}, true),
          placeBody("block", createBlockRig({
            id: "block", mass: 1, half: { x: 0.02, y: 0.02, z: 0.02 }, sites: [],
          }), {
            place: { ...TRIAL_ORIGIN, position: { x: 0, y: 0.1, z: Math.sqrt(0.75) } },
            velocity: { linear: { x: sign * 0.5 / second, y: 0, z: 0 } },
          }),
        ],
        statements: [
          momentAt("early", 0.5), momentAt("there", second), momentAt("end", 2),
          { ...goal, aim: { ...goal.aim, in: target } },
        ],
      });
      const played = playSteps(timed, { durations: [], limits: new Map(), wanted: [], counts: new Map() }, null);
      assert.ok(played.type === "played");
      assert.deepEqual(played.checked.violations, []);
      for (const side of ["left", "right"] as const) {
        const read = (body: number, at: number) => valueOf(readPose({
          passes: timed.passes, staging: timed.staging, pieces: played.movement.pieces, bodies: [body], second: at, side,
        })).bodies[0]!;
        near(read(1, second).root.position.x, sign * 0.5, distance, "target at the named moment");
        near(read(1, 0.5).root.position.x, sign * 0.25 / second, distance, "target at the goal");
        near(read(0, 0.5).values[0]!, sign * 30, TRIAL_SETTING.tolerance.angle, "arm at the goal");
      }
    },
  );

  test.each([-1, 1])("a goal follows a moving joint that itself awaits a free flight, direction %d", (sign) => {
    followFlight(sign, false);
  });

  test.each([-1, 1])("a goal follows a moving joint that awaits a simulated flight, direction %d", (sign) => {
    followFlight(sign, true);
  });

  function followFlight(sign: number, obstacle: boolean): void {
    const follow = goalOnPlace("follow", atMoment("first"), onBody("follower", "tip"), TRIAL_ORIGIN.position);
    const reach = goalOnPlace("reach", atMoment("early"), onBody("writer", "tip"), TRIAL_ORIGIN.position);
    assert.ok(follow.aim.type === "frame" && reach.aim.type === "frame");
    const timed = timeStaging({
      ...TRIAL_SETTING, id: "chain", gravity: TRIAL_ORIGIN.position, end: atMoment("end"),
      bodies: [
        placeBody("follower", createReachRig("follower", ["y"], 1, 0), {}, true),
        placeBody("writer", createReachRig("writer", ["y"], 1, 0), {}, true),
        placeBody("block", createBlockRig({
          id: "block", mass: 1, half: { x: 0.02, y: 0.02, z: 0.02 }, sites: [],
        }), {
          place: { ...TRIAL_ORIGIN, position: { x: 0, y: 0.1, z: Math.sqrt(0.75) } },
          velocity: { linear: { x: sign * 0.5, y: 0, z: 0 } },
        }),
        ...(obstacle ? [placeBody("post", createBlockRig({
          id: "post", mass: null, half: { x: 0.1, y: 0.1, z: 0.1 }, sites: [],
        }), { place: { ...TRIAL_ORIGIN, position: { x: 3, y: 0.1, z: Math.sqrt(0.75) } } }, true)] : []),
      ],
      statements: [
        momentAt("first", 0.25), momentAt("early", 0.5), momentAt("there", 1), momentAt("end", 2),
        { ...follow, aim: { ...follow.aim, in: { type: "held", frame: onBody("writer", "tip"), at: atMoment("early") } } },
        { ...reach, aim: { ...reach.aim, in: offsetFrom(stays("block", atMoment("there")), { x: 0, y: -0.1, z: 0 }) } },
      ],
    });
    const base = valueOf(layBase(timed));
    const ordered = valueOf(orderRequests(timed, base, { durations: [] }));
    if (obstacle) {
      // The post can meet an unbounded body. It is beyond the actual flight,
      // so the run must give the very same places as the formula.
      assert.equal(ordered.requests.length, 1);
      const request = ordered.requests[0]!;
      assert.deepEqual(Array.from(request.leaders), [3]);
      assert.deepEqual(request.held?.map(({ statement, moment }) =>
        [ordered.staging.statements[statement]!.statement.id, ordered.schedule.seconds[moment]]), [["reach", 1]]);
      const run = ordered.steps.findIndex(({ runs }) => runs.some(({ request }) => request === 0));
      const step = (body: number) => ordered.steps.findIndex(({ stretches }) => stretches.some((one) => one.body === body));
      assert.ok(step(3) >= 0 && step(3) < run && run < step(1) && step(1) < step(0));
    } else {
      // Neither arm has solids. Reading the writer must not turn the block's
      // free flight into a simulation that waits for the follower.
      assert.deepEqual(timed.steps.map(({ stretches }) => stretches.map(({ body }) => body)), [[2], [1], [0]]);
      assert.deepEqual(ordered.requests, []);
      assert.deepEqual(ordered.steps, timed.steps);
    }
    assert.equal(settleKept(timed, base, -Infinity), timed);
    assert.equal(settleKept(ordered, base, -Infinity), ordered);
    const played = playSteps(timed, { durations: [], limits: new Map(), wanted: [], counts: new Map() }, null);
    assert.ok(played.type === "played");
    assert.deepEqual(played.checked.violations, []);
    assert.equal(played.movement.runs.length, obstacle ? 1 : 0);
    for (const side of ["left", "right"] as const) {
      for (const second of [0.5, 1]) {
        const flight = valueOf(readPose({
          passes: timed.passes, staging: timed.staging, pieces: played.movement.pieces, bodies: [2], second, side,
        })).bodies[0]!;
        near(flight.root.position.x, sign * 0.5 * second, distance, "the block keeps its free flight");
        near(flight.root.position.z, Math.sqrt(0.75), distance, "the block stays at the requested depth");
      }
      for (const [body, second] of [[0, 0.25], [1, 0.5]] as const) {
        const pose = valueOf(readPose({
          passes: timed.passes, staging: timed.staging, pieces: played.movement.pieces, bodies: [body], second, side,
        }));
        near(pose.bodies[0]!.values[0]!, sign * 30, TRIAL_SETTING.tolerance.angle, "the tip reaches the future place");
      }
    }
  }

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
    const { place, told, values, before, writerPlace, writerValues } = settle([
      goes("follows", "box", "begin", stays("crate", atMoment("half"))),
      goes("waits", "crate", "half", stays("cart", atMoment("end"))),
    ]);
    assert.ok(place !== null);
    near(place.z, 4, distance, "where the cart ends");
    assert.ok(writerPlace !== null);
    near(writerPlace.z, 4, distance, "the writer resolves the later cart before the crate is read");
    assert.deepEqual([told, before, values, writerValues], [[], 1, 0, 0]);
  });

  test("what is kept from an earlier moment or lies in the finished time stays as it is", (): void => {
    assert.ok(settle([goes("follows", "box", "half", stays("cart", atMoment("begin")))]).isSame);
    assert.ok(settle([goes("follows", "box", "begin", stays("cart", atMoment("half")))], 2).isSame);
  });

  test("a moment that never comes gives the value at the begin of the statement, and that is told", (): void => {
    const never: IAutoMovieStagingStatement = {
      type: "instant", id: "never",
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
