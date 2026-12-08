import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { nclose } from "@automovie/config";
import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanSegment,
  IAutoMovieMotionHumanTemplate,
  IAutoMovieVector3,
} from "@automovie/interface";

import {
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanPerformance,
  AutoMovieMotionHumanRefusal,
} from "../index";
import { captureRefusal } from "../internal/test/motions/captureRefusal";
import { humanFixtureBody } from "../internal/test/motions/humanFixtureBody";
import { AutoMovieMotionHumanDance } from "./AutoMovieMotionHumanDance";

describe("AutoMovieMotionHumanDance", () => {
  /**
   * Spin whole revolutions on the spot and turn under a raised hand.
   *
   * Scenarios:
   *
   * 1. A one-revolution right spin publishes `spun` at 1 s and ends at 1.3 s;
   *    halfway through the revolution the hips face backwards, and the
   *    heading at the end is the entry's within 2 degrees.
   * 2. A two-revolution spin publishes `spun` at 1.8 s and returns to its
   *    heading.
   * 3. Through an underarm turn with no partner the right hand stays above the
   *    head.
   * 4. Turns of 1.5 and 0 refuse `parameter` on `turns`.
   *
   * @evidence contracts/development/common.md#meaningful-documentation The scenarios name the cue, the revolution, the raised hand and each refusal axis.
   * @evidence contracts/development/testing.md#behavioral-verification The public templates play in a performance and the displayed hips, hand and head are read by film second.
   * @evidence contracts/development/testing.md#independent-expectations A whole revolution faces backwards at its middle and returns to the entry heading; the cue seconds are the template's published ones.
   */
  test("spins whole revolutions and turns under a raised hand", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const play = <Params extends object>(
      template: IAutoMovieMotionHumanTemplate<Params>,
      params: Params,
    ): AutoMovieMotionHumanPerformance =>
      new AutoMovieMotionHumanPerformance({
        seed: "spin",
        performers: [
          {
            subject: "a",
            body,
            at: { x: 0, y: 0, z: 0 },
            yaw: 0,
            proficiency: { type: "level", level: "trained" },
          },
        ],
        composition: AutoMovieMotionHumanChain.subject("a").play({
          name: "spin",
          template,
          params,
        }).node,
      });
    const event = (take: AutoMovieMotionHumanPerformance, name: string): number => {
      const segment: IAutoMovieMotionHumanSegment = take.segments("a")[0]!;
      return segment.offset + segment.motion.events.find((e) => e.name === name)!.time;
    };
    const facing = (take: AutoMovieMotionHumanPerformance, t: number): IAutoMovieVector3 =>
      AutoMovieEngineQuaternion.rotateVector(
        take.bones("a")(t)[AutoMovieEngineBoneIndex.hips]!.worldRotation,
        { x: 0, y: 0, z: 1 },
      );
    const heading = (v: IAutoMovieVector3): number => (Math.atan2(v.x, v.z) * 180) / Math.PI;

    // 1. One revolution.
    const once = play(AutoMovieMotionHumanDance.spin, {});
    const spun: number = event(once, "spun");
    assert.ok(nclose(spun, 1, 0.02), `spun at ${spun} s`);
    assert.ok(nclose(once.end, 1.3, 0.02), `ends at ${once.end} s`);
    const entry: number = heading(facing(once, 0));
    assert.ok(facing(once, 0.6).z < -0.5, `faces backwards mid-turn: ${facing(once, 0.6).z}`);
    assert.ok(Math.abs(heading(facing(once, once.end)) - entry) < 2, "back to the entry heading");

    // 2. Two revolutions.
    const twice = play(AutoMovieMotionHumanDance.spin, { turns: 2 });
    assert.ok(nclose(event(twice, "spun"), 1.8, 0.02), "two revolutions spun at 1.8 s");
    assert.ok(Math.abs(heading(facing(twice, twice.end)) - entry) < 2, "two revolutions back to the heading");

    // 3. An underarm turn alone.
    const under = play(AutoMovieMotionHumanDance.underarmTurn, {});
    for (const t of [0.4, 0.6, 0.8]) {
      const bones = under.bones("a")(t);
      const hand: IAutoMovieVector3 = bones[AutoMovieEngineBoneIndex.rightHand]!.worldPosition;
      const head: IAutoMovieVector3 = bones[AutoMovieEngineBoneIndex.head]!.worldPosition;
      assert.ok(hand.y > head.y, `hand above the head at ${t} s`);
      assert.ok(AutoMovieEngineVector3.length({ x: hand.x - head.x, y: 0, z: hand.z - head.z }) < 0.3, `hand over the head at ${t} s`);
    }

    // 4. Refusals.
    for (const turns of [1.5, 0]) {
      const refused = captureRefusal(AutoMovieMotionHumanRefusal, () =>
        play(AutoMovieMotionHumanDance.spin, { turns }).end,
      );
      assert.equal(refused?.kind, "parameter");
      assert.equal(refused?.axis, "turns");
    }
  });
});
