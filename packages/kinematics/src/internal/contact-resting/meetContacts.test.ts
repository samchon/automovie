import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  IAutoMovieStagingGoal,
  IAutoMovieStagingResult,
  IAutoMovieStagingStatement,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { frameMotion } from "../frame-moving/frameMotion";
import type { IPassState } from "../leg-solving/IPassState";
import type { ITimed } from "../leg-solving/ITimed";
import { layBase } from "../root-carrying/layBase";
import { setTimes } from "../schedule-setting/setTimes";
import { atMoment } from "../test/trial/atMoment";
import { createDrive } from "../test/trial/createDrive";
import { goalOnPlace } from "../test/trial/goalOnPlace";
import { near } from "../test/trial/near";
import { onBody } from "../test/trial/onBody";
import { withTimed } from "../test/trial/withTimed";
import { meetContacts } from "./meetContacts";

const EMPTY: IPassState = { durations: [], limits: new Map(), wanted: [], counts: new Map() };

/** The box goes to the cart with 3 m in a second. The cart drives 1 m beside it. */
const chases = (most?: number): readonly IAutoMovieStagingStatement[] => {
  const goal: IAutoMovieStagingGoal = goalOnPlace("reaches", atMoment("met"), onBody("box"), { x: 0, y: 0, z: 0 });
  assert.ok(goal.aim.type === "frame");
  return [
    {
      type: "instant", id: "met",
      bounds: [{
        after: atMoment("begin"), least: 0.01, ...(most === undefined ? {} : { most }),
        prefers: { type: "reach", frame: onBody("box"), to: onBody("cart"), distance: 3, seconds: 1, power: 1 },
      }],
    },
    { ...goal, aim: { ...goal.aim, in: onBody("cart") } },
  ];
};

/** Look for the contact in the step of the box, with the seconds of its moment. */
const meet = (timed: ITimed, state: IPassState) => {
  const laid = layBase(timed);
  assert.ok(laid.success);
  const step: number = timed.steps.findIndex(({ stretches }) => stretches.some(({ body }) => timed.staging.bodies[body]!.id === "box"));
  // Each set of times begins anew from the ways as they were laid.
  const solve = (next: IPassState): IAutoMovieStagingResult<ITimed> =>
    setTimes({ passes: timed.passes, staging: timed.staging, reads: timed.reads, ways: timed.ways.map(({ way }) => way), state: next });
  const answer = meetContacts(timed, state, step, laid.value, solve);
  const goal = timed.staging.statements.at(-1)!;
  const second: number = timed.schedule.seconds[goal.from]!;
  const cart = frameMotion(timed, laid.value.pieces, [goal.frames[0]!], second, "left");
  assert.ok(cart.success);
  return { ...answer, second, cart: cart.value[0]!.at.position.z };
};

describe("A second that the movement of a target decides", (): void => {
  test("the times are set again once, and the contact then lies where both are", (): void => {
    withTimed(createDrive(chases()), (timed) => {
      const first = meet(timed, EMPTY);
      assert.ok(first.next !== null, JSON.stringify({ second: first.second, open: timed.open, may: timed.reads.statements.at(-1)?.may, rounds: first.rounds }));
      const again = meet(first.next.timed, first.next.state);
      near(3 * again.second, AutoMovieGeometryMath.hypot(1, again.cart), 0.01, "the way of the box in its wanted time");
      assert.deepEqual([again.next, again.rounds], [null, []]);
    });
  });

  test("a stated latest second that comes too early stands", (): void => {
    withTimed(createDrive(chases(0.1)), (timed) => {
      assert.equal(meet(timed, EMPTY).next, null);
    });
  });

  test("the box is worked on behind the cart that it goes to", (): void => {
    withTimed(createDrive(chases()), ({ staging, steps }) => {
      const stepOf = (name: string): number => steps.findIndex(({ stretches }) => stretches.some(({ body }) => staging.bodies[body]!.id === name));
      assert.ok(stepOf("cart") < stepOf("box"));
    });
  });
});
