import type { IAutoMovieStagingGoal, IAutoMovieStagingStatement } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { TRIAL_LOCATION } from "../test/trial/TRIAL_LOCATION";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { TRIAL_WORLD } from "../test/trial/TRIAL_WORLD";
import { atMoment } from "../test/trial/atMoment";
import { goalOnPlace } from "../test/trial/goalOnPlace";
import { near } from "../test/trial/near";
import { onBody } from "../test/trial/onBody";
import { playBlow } from "../test/trial/playBlow";
import { spanOf } from "../test/trial/spanOf";
import type { IPushed } from "./IPushed";
import type { ITimed } from "./ITimed";
import { findingsOf } from "./findingsOf";
import { pushOfStrike } from "./pushOfStrike";
import { readPose } from "./readPose";
import { speedOfStrike } from "./speedOfStrike";
import { strikesAt } from "./strikesAt";

const G: number = -TRIAL_SETTING.gravity.y;

/** Error of a push on 2 kg whose flight may miss its place by the tolerance after a second. */
const NEAR: number = 4 * TRIAL_SETTING.tolerance.distance;

/** The block shall be 4 m along X a second after the blow. */
const LANDS: IAutoMovieStagingGoal = goalOnPlace("there", atMoment("lands"), onBody("block"), { x: 4, y: 0, z: 0 });

/** What the blow has to give, and with which speed the hand has to come for it. */
function ask(more: readonly IAutoMovieStagingStatement[]): {
  readonly pushed: IPushed | null;
  readonly speed: ReturnType<typeof speedOfStrike>["value"];
  readonly kinds: readonly string[];
} {
  return playBlow({ law: { type: "solid", rebound: 0 }, leaves: more.includes(LANDS) ? [4, 0, 0] : [0, 0, 0], more }, (timed: ITimed, pieces) => {
    const { statement } = strikesAt(timed).get(1)![0]!;
    const pushed: IPushed | null = pushOfStrike(timed, { pieces }, statement).value;
    if (pushed === null) return { pushed, speed: null, kinds: [] };
    const pose = readPose({ passes: timed.passes, staging: timed.staging, pieces, bodies: [0, 1], second: 1, side: "left" });
    assert.ok(pose.success);
    const { value: speed, ...answer } = speedOfStrike(timed, { pieces }, pose.value, statement, pushed);
    return { pushed, speed, kinds: answer.success ? [] : answer.errors.map(({ kind }) => kind) };
  });
}

describe("What a strike has to give", (): void => {
  test("nothing is asked where nobody states how the block leaves", (): void => {
    assert.equal(ask([]).pushed, null);
  });

  test("a place behind the blow tells the push and its direction", (): void => {
    const { push, normal, at, mass } = ask([LANDS]).pushed!;
    near(push.x, 2 * 4, NEAR, "4 m in a second");
    near(push.y, (2 * G) / 2, NEAR, "up and down again in a second");
    near(push.z, 0, NEAR, "nothing sideways");
    near(normal.x, 4 / Math.hypot(4, G / 2), 1e-3, "along the push");
    assert.deepEqual([at, mass], [{ x: 0, y: 0, z: 0 }, 2]);
  });

  test("an equal hand that keeps on with the block comes at twice its speed", (): void => {
    const { speed } = ask([LANDS]);
    near(speed!.velocity.x, 2 * 4, NEAR, "along X");
    near(speed!.velocity.y, (2 * G) / 2, NEAR, "along Y");
    assert.equal(speed!.along, null);
  });

  test("a push that the flying block shares with another body is told, and one that it has alone is not", (): void => {
    const kindsOf = (other: string): readonly string[] => {
      const pushes: IAutoMovieStagingStatement = {
        type: "influence", id: "pushes", location: TRIAL_LOCATION, when: spanOf(atMoment("hit"), atMoment("lands")),
        law: {
          type: "force", in: TRIAL_WORLD, force: { x: 0, y: 0, z: 1 },
          at: { type: "between", members: [{ frame: onBody("block", "middle"), weight: 1 }, { frame: onBody(other, "side"), weight: 1 }] },
        },
      };
      return playBlow({ law: { type: "solid", rebound: 0 }, leaves: [4, 0, 0], more: [LANDS, pushes] }, (timed, pieces) =>
        findingsOf(pushOfStrike(timed, { pieces }, strikesAt(timed).get(1)![0]!.statement)).map(({ kind }) => kind));
    };
    assert.deepEqual([kindsOf("hand"), kindsOf("block")], [["uncalculated"], []]);
  });

  test("a stated arrival counts, and both statements are told", (): void => {
    const arrives: IAutoMovieStagingStatement = {
      ...LANDS, id: "arrives", when: { type: "moment", at: atMoment("hit") },
      aim: { ...LANDS.aim, frame: onBody("hand", "middle"), velocity: { linear: { x: 1, y: 0, z: 0 } } } as typeof LANDS.aim,
    };
    const { speed, kinds } = ask([LANDS, arrives]);
    assert.deepEqual([speed, kinds], [null, ["conflict"]]);
  });
});
