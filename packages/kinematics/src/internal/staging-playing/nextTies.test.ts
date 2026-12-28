import type {
  IAutoMovieRigCoupling,
  IAutoMovieStaging,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieKinematicsMotionPlaying } from "../../services/AutoMovieKinematicsMotionPlaying";
import { AutoMovieKinematicsStagingNaming } from "../../services/AutoMovieKinematicsStagingNaming";
import type { AutoMovieKinematicsStepPlaying } from "../../services/AutoMovieKinematicsStepPlaying";
import { AutoMovieKinematicsTieCarrying } from "../../services/AutoMovieKinematicsTieCarrying";
import { bindPasses } from "../test/bindPasses";
import { playFirstLeg } from "../test/playFirstLeg";
import { playInLegs } from "../test/playInLegs";
import { atMoment } from "../test/trial/atMoment";
import { createHeldDrive } from "../test/trial/createHeldDrive";
import { createReachRig } from "../test/trial/createReachRig";
import { near } from "../test/trial/near";
import { placeBody } from "../test/trial/placeBody";
import { compileStagingMotion } from "./compileStagingMotion";
import { continueStaging } from "./continueStaging";
import { engageBodies } from "./engageBodies";
import { firstTies } from "./firstTies";
import { markLocks } from "./markLocks";
import { nextTies } from "./nextTies";
import { readBegunTies } from "./readBegunTies";

/** Degrees of the first hinge from which on the second one is taken along. */
const CATCH: number = 30;

/** The first hinge turns from 0 to 60 degrees in 4 s. The second one goes along while the first is beyond a value. */
const stage = (from: number = CATCH): IAutoMovieStaging => {
  const drive: IAutoMovieStaging = createHeldDrive([
    {
      type: "keys",
      id: "turns",
      body: "arm",
      pace: { type: "keyed" },
      keys: [
        { at: atMoment("begin"), values: [{ of: "h0", axis: "turn", value: 0 }] },
        { at: atMoment("end"), values: [{ of: "h0", axis: "turn", value: 60 }] },
      ],
    },
  ]);
  const catches: IAutoMovieRigCoupling = {
    type: "table",
    id: "catches",
    leader: { of: "h0", axis: "turn" },
    follower: { of: "h1", axis: "turn" },
    rows: [
      { leader: -170, follower: -170 },
      { leader: 170, follower: 170 },
    ],
    while: [
      {
        coordinate: { of: "h0", axis: "turn" },
        range: { least: from, most: 170 },
      },
    ],
    at: "engaged",
  };
  const rig = {
    ...createReachRig("arm", ["y", "y"], 1, 0),
    couplings: [catches],
  };
  return { ...drive, bodies: [placeBody("arm", rig, {}, true), ...drive.bodies] };
};
const played = playFirstLeg(stage());
const first: AutoMovieKinematicsStepPlaying.ILegTies = firstTies(played.staging)!;
const ask = (ties: AutoMovieKinematicsStepPlaying.ILegTies, second: number = 0, finished: number = 4) =>
  nextTies({
    ...played,
    motion: () => played.motion,
    leg: { second, ties },
    finished: Float64Array.from(played.staging.bodies, () => finished),
  });
const [change] = ask(first).changes;

describe("A tie between the joints of a rig that binds only while something is true", (): void => {
  test("a continued hinge keeps its original range about the angle where the tie engaged", () => {
    const tie: IAutoMovieRigCoupling = {
      type: "sum", id: "play", at: "engaged", range: { least: -5, most: 5 },
      terms: [{ coordinate: { of: "h0" }, factor: 1 }],
    };
    const rig = { ...createReachRig("arm", ["y"], 1, 0), couplings: [tie] };
    const drive = createHeldDrive([{
      type: "keys", id: "turns", body: "arm", pace: { type: "keyed" },
      keys: [
        { at: atMoment("begin"), values: [{ of: "h0", axis: "turn", value: 20 }] },
        { at: atMoment("end"), values: [{ of: "h0", axis: "turn", value: 24 }] },
      ],
    }]);
    const arm = placeBody("arm", rig, { values: [{ of: "h0", axis: "turn", value: 20 }] }, true);
    const result = compileStagingMotion({
      passes: bindPasses(), staging: { ...drive, bodies: [arm, ...drive.bodies] },
      rig: () => assert.fail("All rigs are inline."), continues: null,
    });
    assert.ok(result.value?.timed);
    const { motion, timed } = result.value;
    const state = AutoMovieKinematicsMotionPlaying.state({ motion, second: motion.interval.end, side: "left" });
    assert.ok(state.success);
    const resumed = continueStaging({
      ...timed.staging,
      bodies: timed.staging.bodies.map((body) => ({ ...body, start: null })),
    }, state.value);
    near(resumed.bodies[0]!.start!.values[0]!, 24, 0.1, "the angle at the join");
    const remembered = firstTies(resumed)!.states.get("arm")![0]!;
    near(remembered.at, 20, 0.1, "the angle at engagement");
    const bound = engageBodies(resumed, firstTies(resumed)).bodies[0]!.rig.couplings[0]!;
    assert.ok(bound.type === "sum");
    near(bound.least, 15, 0.1, "the lower limit");
    near(bound.most, 25, 0.1, "the upper limit");
  });

  test("a motion remembers both sides of engagement independently of sample order", () => {
    const result = compileStagingMotion({
      passes: bindPasses(), staging: stage(),
      rig: () => assert.fail("All rigs are inline."), continues: null,
    });
    assert.ok(result.value?.timed);
    const { motion } = result.value;
    const changes = motion.bodies[0]!.ties!;
    assert.equal(changes.length, 2);
    assert.equal(motion.bodies[1]!.ties, undefined);
    for (const side of ["right", "left", "right"] as const) {
      const state = AutoMovieKinematicsMotionPlaying.state({ motion, second: changes[1]!.second, side });
      assert.ok(state.success);
      const { sample } = state.value.bodies[0]!;
      assert.ok(sample.type === "present");
      assert.equal(sample.ties![0]!.engaged, side === "right");
    }
  });

  test("the states are those of the declared pose, for bodies with such a tie alone", (): void => {
    assert.deepEqual([...first.states.keys()], ["arm"]);
    assert.deepEqual(first.states.get("arm")!.map(({ engaged }) => engaged), [false]);
    assert.equal(firstTies(playFirstLeg(createHeldDrive([])).staging), null);
  });

  test("it engages where its condition is met, and nothing is said of what is not finished", (): void => {
    assert.ok(change !== undefined);
    assert.deepEqual([change.body, change.stays, change.states[0]!.engaged], ["arm", false, true]);
    const [turn] = AutoMovieKinematicsTieCarrying.valuesAt(played.motion, 0, change.second, "right");
    near(turn!, CATCH, 0.2, "the turn at which it engages");
    assert.deepEqual(ask(first, 0, change.second / 2).changes, []);
  });

  test("a body whose end never comes has its ties judged up to the end of the staging", (): void => {
    const { staging, timed, motion } = played;
    const never: number = staging.moments.length;
    const answer = nextTies({
      staging: { ...staging, bodies: staging.bodies.map((body) => ({ ...body, to: never })) },
      timed: { ...timed, schedule: { ...timed.schedule, seconds: Float64Array.of(...timed.schedule.seconds.subarray(0, never), Infinity) } },
      motion: () => motion,
      leg: { second: 0, ties: first },
      finished: Float64Array.from(staging.bodies, () => Infinity),
    });
    assert.deepEqual(answer.changes, ask(first).changes);
  });

  test("in a leg every rig has plain couplings, and a staging without such ties stays the same", (): void => {
    const engaged = engageBodies(played.staging, { states: new Map([["arm", change!.states]]) });
    assert.ok(engaged.bodies[0]!.rig.couplings.every((one) => !("while" in one)));
    assert.equal(engaged.bodies[1], played.staging.bodies[1]);
    assert.equal(engageBodies(played.staging, null), played.staging);
  });

  test("ties that come back to the states before two times in a row stay so, and that is told", (): void => {
    const { second, states } = change!;
    const own = (at: number, one: AutoMovieKinematicsTieCarrying.ITieChange["states"]): AutoMovieKinematicsTieCarrying.ITieChange => ({ body: "arm", second: at, states: one, stays: false });
    const changes: readonly AutoMovieKinematicsTieCarrying.ITieChange[] = [own(second - 0.02, states), own(second - 0.01, first.states.get("arm")!)];
    const { changes: next, findings } = ask({ ...first, changes }, second - 0.01);
    assert.deepEqual(next.map(({ stays }) => stays), [true]);
    assert.deepEqual(findings.map(({ finding: { kind, segments } }) => [kind, segments]), [["undecided", ["bodies", 0, "rig"]]]);
    assert.deepEqual(ask({ ...first, changes: [...changes, ...next] }, second - 0.01).changes, []);
  });

  test("a body that begins in another pose than its declared one has its ties read there once", (): void => {
    const read = (ties: AutoMovieKinematicsStepPlaying.ILegTies) =>
      readBegunTies({
        staging: played.staging,
        seconds: played.timed.schedule.seconds,
        ties,
        motion: () => played.motion,
        from: -Infinity,
        until: Infinity,
      });
    assert.equal(read(first), null);
    const wrong: AutoMovieKinematicsStepPlaying.ILegTies = { ...first, states: new Map([["arm", change!.states]]) };
    const right: AutoMovieKinematicsStepPlaying.ILegTies | null = read(wrong);
    assert.deepEqual([right?.isRead, right?.states.get("arm")![0]!.engaged], [true, false]);
    assert.equal(read({ ...wrong, isRead: true }), null);
  });

  test("each change is a moment that has passed, with a name of its own", (): void => {
    const begin: string = AutoMovieKinematicsStagingNaming.nameMoments(played.staging)[0]!;
    const changes: readonly AutoMovieKinematicsTieCarrying.ITieChange[] = [change!, { ...change!, second: 3 }];
    const marked = markLocks(played.staging, {
      second: 3, by: null, decided: [], passed: new Map([[begin, 0]]), curved: new Map(), locks: [], ties: { ...first, changes },
    });
    const keys: readonly string[] = AutoMovieKinematicsStagingNaming.nameMoments(marked.staging);
    assert.equal(new Set(keys).size, keys.length);
    assert.deepEqual(keys.slice(-2).map((key) => marked.leg.passed.get(key)), [change!.second, 3]);
    assert.equal(marked.leg.by, keys.at(-1));
  });

  test("the second hinge stands up to there and goes along from there on, from where it was", (): void => {
    const { legs, motion, timed } = playInLegs(stage());
    assert.equal(legs.length, 2);
    const { second, bodies } = legs[1]!;
    assert.deepEqual(bodies, ["arm"]);
    near(AutoMovieKinematicsTieCarrying.valuesAt(motion, 0, second, "left")[1]!, 0, 0.06, "the second hinge before");
    const [leader, follower] = AutoMovieKinematicsTieCarrying.valuesAt(motion, 0, 4, "left");
    near(follower!, leader! - CATCH, 0.2, "the second hinge at the end");
    // What is given out names the declared rig, whose ties whoever plays it follows by itself.
    assert.ok("while" in timed.staging.bodies[0]!.rig.couplings[0]!);
    assert.equal(motion.bodies[0]!.rig.digest, timed.staging.bodies[0]!.rig.digest);
  });
});
