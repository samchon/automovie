import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPrepared,
} from "@automovie/interface";

import { AutoMovieMotionHumanRitual } from "../index";
import { humanFixtureBody } from "../internal/test/motions/humanFixtureBody";
import { motionActionContext } from "../internal/test/motions/motionActionContext";

describe("AutoMovieMotionHumanRitual sign of the cross plan", () => {
  /**
   * Pin the order of the sign of the cross's touches by rite.
   *
   * Scenarios, on m-average standing:
   *
   * 1. The Latin rite with the right hand, the defaults: the forehead, the
   *    sternum, the left shoulder and the right shoulder are touched in that
   *    order, each after the one before, and the act ends after the last.
   * 2. The Byzantine rite with the left hand: the right shoulder is touched
   *    before the left.
   * 3. Each act publishes its four touches once and no other region.
   *
   * @evidence contracts/development/common.md#meaningful-documentation The scenarios name each rite's order and the signing hand.
   * @evidence contracts/development/testing.md#behavioral-verification The public template prepares each rite from one standing body and reads only its events and end.
   * @evidence contracts/development/testing.md#independent-expectations The orders are written from the rites as the contract states them, not read from the template.
   */
  test("touches the forehead, the sternum and the shoulders in the rite's order", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    for (const [label, params, order] of [
      [
        "Latin, right hand",
        {},
        ["forehead", "sternum", "shoulderLeft", "shoulderRight"],
      ],
      [
        "Byzantine, left hand",
        { hand: "left", rite: "byzantine" },
        ["forehead", "sternum", "shoulderRight", "shoulderLeft"],
      ],
    ] as const) {
      const plan: IAutoMovieMotionHumanPrepared = AutoMovieMotionHumanRitual.signOfCross(
        motionActionContext(body, params),
      );
      const touched: { name: string; time: number }[] = plan.events.filter(
        ({ name }) => (order as readonly string[]).includes(name),
      );
      assert.deepStrictEqual(
        touched.map(({ name }) => name),
        [...order],
        `${label}: each region touched once, in order`,
      );
      assert.ok(
        touched.every(({ time }, i) => i === 0 || time > touched[i - 1]!.time) &&
          touched[0]!.time > 0 &&
          plan.end > touched[touched.length - 1]!.time,
        `${label}: the hand reaches the forehead first, moves on between touches and returns after the last`,
      );
    }
  });
});

describe("AutoMovieMotionHumanRitual genuflection plan", () => {
  /**
   * Pin the genuflection as the kneel's half kneel on the right knee, risen
   * from at once.
   *
   * Scenarios, on m-average standing:
   *
   * 1. The kneel's events come in its order: the step back, the knee's
   *    contact, the settle, the knee leaving the floor and the stand, each
   *    after the one before, and the act ends with the stand.
   * 2. The knee leaves the floor as it settles: the genuflection holds no time.
   * 3. The left foot bears throughout and the right knee bears between its
   *    contact and its lifting; no left knee touches the floor.
   *
   * @evidence contracts/development/common.md#meaningful-documentation The scenarios name the kneel's events, the zero hold and the bearing parts.
   * @evidence contracts/development/testing.md#behavioral-verification The public template prepares one standing body and reads only its events and contact windows.
   * @evidence contracts/development/testing.md#independent-expectations The order and the zero hold follow from the kneel's documented events and the Missal's "rises at once"; the bearing parts from a right-knee half kneel.
   */
  test("kneels on the right knee beside the left foot and rises at once", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const plan: IAutoMovieMotionHumanPrepared = AutoMovieMotionHumanRitual.genuflect(
      motionActionContext(body, {}),
    );
    const at = (name: string): number => {
      const event = plan.events.find((e) => e.name === name);
      assert.ok(event !== undefined, `the genuflection publishes ${name}`);
      return event.time;
    };
    const order: readonly string[] = ["stepBack", "kneeContact", "settled", "kneeOff", "stood"];
    for (const [i, name] of order.slice(1).entries())
      assert.ok(at(order[i]!) <= at(name), `${order[i]} at ${at(order[i]!)} s comes before ${name} at ${at(name)} s`);
    assert.ok(Math.abs(at("kneeOff") - at("settled")) < 1e-9, `the knee leaves as it settles (${at("settled")} s, ${at("kneeOff")} s)`);
    assert.ok(at("stood") <= plan.end + 1e-9, `the act ends with the stand at ${at("stood")} s`);
    const share = (name: string): number => at(name) / plan.end;
    const left = plan.contacts.filter((c) => c.part === "leftFoot");
    assert.ok(left.some((c) => c.start <= 1e-9 && c.end >= 1 - 1e-9), "the left foot bears throughout");
    assert.ok(
      plan.contacts.some((c) => c.part === "rightLowerLeg" && Math.abs(c.start - share("kneeContact")) < 1e-6),
      `the right knee bears from its contact; windows: ${JSON.stringify(plan.contacts.map((c) => [c.part, c.start, c.end]))}`,
    );
    assert.ok(!plan.contacts.some((c) => c.part === "leftLowerLeg"), "no left knee touches the floor");
  });
});
