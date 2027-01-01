import type { IAutoMovieRig, IAutoMovieStagingStatement } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { TRIAL_WORLD } from "../test/trial/TRIAL_WORLD";
import { atMoment } from "../test/trial/atMoment";
import { baseOf } from "../test/trial/baseOf";
import { createBlockRig } from "../test/trial/createBlockRig";
import { createReachRig } from "../test/trial/createReachRig";
import { goalOnPlace } from "../test/trial/goalOnPlace";
import { momentAt } from "../test/trial/momentAt";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";
import { spanOf } from "../test/trial/spanOf";
import { withTimed } from "../test/trial/withTimed";
import { playSteps } from "./playSteps";

const BLOCK: IAutoMovieRig = createBlockRig({ id: "block", half: { x: 0.1, y: 0.1, z: 0.1 }, mass: 2, sites: [] });
/** The same block with a cord of 1 kg that hangs under it. */
const HANGER: IAutoMovieRig = {
  ...BLOCK,
  loose: [{
    type: "cord", id: "line", material: "surface", closed: false, radius: 0.01, density: 2, stretch: null, bend: 0, twist: 0, damping: 0.5,
    rest: Float64Array.of(0, -0.1, 0, 0, -0.35, 0, 0, -0.6, 0), fixed: [{ link: "blockBody", points: Uint32Array.of(0) }],
  }],
};

/**
 * How many steps were finished whenever the end of the work was asked for, as three blocks stay where they are.
 *
 * @param rig The last block, with or without a cord.
 * @param isLifted Whether a force as great as its weight bears the last block to where it shall be at the end, so that its
 *   mass leads it. Otherwise it stands on a way of its own.
 */
function trace(rig: IAutoMovieRig, isLifted: boolean, beside = false) {
  const ids = ["first", "second", "third"] as const;
  const at = (x: number) => ({ position: { x, y: 2, z: 0 }, rotation: TRIAL_ORIGIN.rotation });
  return withTimed({
    ...TRIAL_SETTING, id: "hangs", end: atMoment("end"),
    bodies: [...ids.map((id, index) => ({
      ...placeBody(id, id === "third" ? rig : BLOCK, { place: at(index) }), ...(id === "third" && rig !== BLOCK ? { simulates: ["line"] } : {}),
    })), ...(beside ? [placeBody("arm", createReachRig("arm", ["y", "y"], 0.5, 30), { place: at(5) }, true)] : [])],
    statements: [
      momentAt("begin", 0), momentAt("end", 1),
      ...ids.flatMap((id, index): readonly IAutoMovieStagingStatement[] => (isLifted && id === "third"
        ? [
            {
              type: "influence", id: "lifts", when: spanOf(atMoment("begin"), atMoment("end")),
              law: { type: "force", at: onBody(id), in: TRIAL_WORLD, force: { x: 0, y: -2 * TRIAL_SETTING.gravity.y, z: 0 } },
            },
            // Without a place at the end the block would hang free, and one run would move it with its cord.
            goalOnPlace("arrives", atMoment("end"), onBody(id), at(index).position),
          ]
        : [baseOf(`${id}-stays`, id, spanOf(atMoment("begin"), atMoment("end")), [], {
            root: { in: TRIAL_WORLD, keys: [{ at: atMoment("begin"), place: at(index) }] },
          })])),
      ...(beside ? [goalOnPlace("reaches", atMoment("end"), onBody("arm", "tip"), { x: 5.48, y: 2, z: 0.64 })] : []),
    ],
  }, (timed) => {
    const finished: number[] = [];
    const solves: number[] = [];
    const checks: number[] = [];
    const attempts: number[] = [];
    const simulations: number[] = [];
    const played = playSteps({
      ...timed,
      passes: {
        ...timed.passes,
        debit(resource, count, reason) {
          if (resource === "attempts") attempts.push(finished.length);
          timed.passes.debit?.(resource, count, reason);
        },
        simulateLoose(unit, props) {
          simulations.push(finished.length);
          return timed.passes.simulateLoose(unit, props);
        },
        checkBase: (unit, props) => {
          checks.push(finished.length);
          return timed.passes.checkBase(unit, props);
        },
        solvePose: (unit, props) => {
          if (props.staging.bodies.some(({ id }) => id === "arm")) solves.push(finished.length);
          return timed.passes.solvePose(unit, props);
        },
      },
    }, { durations: [], limits: new Map(), wanted: [], counts: new Map() }, null, {
      open: () => ({ moment: 0, bodies: new Set(timed.staging.bodies.keys()), state: null, finished: null, loose: [] }),
      ends: ({ done }) => {
        finished.push(done.size);
        return timed.schedule.seconds[1]!;
      },
    });
    assert.equal(played.type, "played");
    // What runs a cord may be a step of its own, so the steps count as they were played.
    const { steps } = played.timed;
    return { finished, played, solves, checks, attempts, simulations, count: steps.length, hangs: steps.findIndex(({ stretches }) => stretches.some(({ body }) => body === 2)) };
  });
}

/** The numbers of finished steps from one of them to the last. */
const upTo = (from: number, count: number): readonly number[] => Array.from({ length: count + 1 - from }, (_, index) => from + index);

test("a cord that pulls more than its block has counted brings no step before that block again", (): void => {
  const { finished, played, count, hangs } = trace(HANGER, true);
  assert.ok(hangs > 0 && count > 2, `${hangs} of ${count}`);
  assert.deepEqual(finished, [...upTo(0, count), ...upTo(hangs, count)]);
  assert.equal(played.loose.length, 1);
  // Without a cord nothing is played again.
  const plain = trace(BLOCK, true);
  assert.deepEqual(plain.finished, upTo(0, plain.count));
});

test("a cord brings no step again whose block goes on a way of its own", (): void => {
  const { finished, played, count } = trace(HANGER, false);
  assert.deepEqual(finished, upTo(0, count));
  // The block bears the cord, and nothing of its movement was left uncounted.
  assert.ok(played.movement.outside.loads.some(({ forces }) => forces.length > 0));
  assert.ok(played.rounds.every(({ work }) => work !== "load"), JSON.stringify(played.rounds));
});

test("a requested leg replays a changed load without another solve of the later independent arm", (): void => {
  const { finished, played, solves, checks, count, hangs, attempts, simulations } = trace(HANGER, true, true);
  assert.deepEqual(finished, [...upTo(0, count), ...upTo(hangs, count)]);
  const arm = played.timed.steps.findIndex(({ stretches }) => stretches.some(({ body }) => body === 3));
  assert.ok(arm > hangs);
  assert.deepEqual(solves, [arm + 1]);
  assert.deepEqual(attempts.filter((at) => at === arm + 1), [arm + 1]);
  assert.ok(!attempts.includes(count + 2 + arm - hangs));
  assert.ok(simulations.length > 0);
  assert.ok(attempts.includes(hangs + 1));
  assert.ok(attempts.includes(count + 2));
  assert.ok(checks.includes(arm + 1));
  assert.ok(!checks.includes(count + 2 + arm - hangs), "the independent step has already been checked");
  assert.ok(checks.includes(finished.length), "the combined movement needs its own last check");
  const control = trace(BLOCK, true, true);
  assert.deepEqual(control.simulations, []);
  const replay = trace(HANGER, true, true);
  assert.deepEqual(replay.attempts, attempts);
  assert.deepEqual(replay.simulations, simulations);
  const pieces = (result: typeof played) => result.movement.pieces.filter(({ body }) => body === 3);
  assert.ok(pieces(played).length > 0);
  assert.deepEqual(pieces(played), pieces(control.played));
});
