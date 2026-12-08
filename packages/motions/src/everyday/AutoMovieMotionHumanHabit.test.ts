import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { AutoMovieEngineBoneIndex, AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanSegment,
  IAutoMovieMotionHumanTemplate,
} from "@automovie/interface";

import {
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanPerformance,
  AutoMovieMotionHumanRefusal,
} from "../index";
import { captureRefusal } from "../internal/test/motions/captureRefusal";
import { humanFixtureBody } from "../internal/test/motions/humanFixtureBody";
import { AutoMovieMotionHumanEveryday } from "./AutoMovieMotionHumanEveryday";
import { AutoMovieMotionHumanHabit } from "./AutoMovieMotionHumanHabit";

describe("AutoMovieMotionHumanHabit", () => {
  /**
   * Mime the habits with a free right hand and refuse a photograph without a
   * camera.
   *
   * Scenarios:
   *
   * 1. `checkPhone`, `smoke`, `lightCigarette`, `selfie`, `applyLipstick`,
   *    `rubEyes`, `blowNose`, `applyCream` and `sniff`, mimed, each publish
   *    their arrival event (`atSheet`, `atLips`, `atLips`, `shutter`,
   *    `atLips`, `atEyes`, `atNose`, `atFace`, `atNose`) inside the act; the
   *    right hand rises at least 0.3 m above its entry there and returns
   *    within 2 cm of it by the end.
   * 2. `checkPhone` holds a given 2 s at the face: the act outlasts the
   *    default-hold act by about a second less than 3 s.
   * 3. `fanSelf` raises the right hand at least 0.3 m at its middle and its
   *    six beats outlast the plain wave's three.
   * 4. `photograph` without a camera in hand refuses `affordance`.
   *
   * @evidence contracts/development/common.md#meaningful-documentation The scenarios name each habit's arrival cue, the raised hand, the return and the refusal.
   * @evidence contracts/development/testing.md#behavioral-verification The public templates play in a performance and the displayed right hand is read by film second.
   * @evidence contracts/development/testing.md#independent-expectations The arrival names are each row's; the read task's default hold is its row's 3 s; the fanning's six beats against the wave's own three are the gesture contract's counts.
   */
  test("mimes each habit and refuses a photograph without a camera", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const play = <Params extends object>(
      template: IAutoMovieMotionHumanTemplate<Params>,
      params: Params,
    ): AutoMovieMotionHumanPerformance =>
      new AutoMovieMotionHumanPerformance({
        seed: "habit",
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
          name: "habit",
          template,
          params,
        }).node,
      });
    const cases = [
      [AutoMovieMotionHumanHabit.checkPhone, "atSheet"],
      [AutoMovieMotionHumanHabit.smoke, "atLips"],
      [AutoMovieMotionHumanHabit.lightCigarette, "atLips"],
      [AutoMovieMotionHumanHabit.selfie, "shutter"],
      [AutoMovieMotionHumanHabit.applyLipstick, "atLips"],
      [AutoMovieMotionHumanHabit.rubEyes, "atEyes"],
      [AutoMovieMotionHumanHabit.blowNose, "atNose"],
      [AutoMovieMotionHumanHabit.applyCream, "atFace"],
      [AutoMovieMotionHumanHabit.sniff, "atNose"],
    ] as const;
    const refusals: string[] = [];
    for (const [template, at] of cases) {
      const take: AutoMovieMotionHumanPerformance | AutoMovieMotionHumanRefusal = (() => {
        try {
          const played: AutoMovieMotionHumanPerformance = play(
            template as IAutoMovieMotionHumanTemplate<object>,
            {},
          );
          played.bones("a")(0);
          return played;
        } catch (error: unknown) {
          if (error instanceof AutoMovieMotionHumanRefusal) return error;
          throw error;
        }
      })();
      if (take instanceof AutoMovieMotionHumanRefusal) {
        refusals.push(`${template.name}: ${take.message}`);
        continue;
      }
      const segment: IAutoMovieMotionHumanSegment = take.segments("a")[0]!;
      const arrival = segment.motion.events.find((e) => e.name === at);
      assert.ok(arrival !== undefined, `${at} published`);
      const time: number = segment.offset + arrival.time;
      assert.ok(time > 0 && time < take.end, `${at} inside the act`);
      const hand = (t: number) => take.bones("a")(t)[AutoMovieEngineBoneIndex.rightHand]!.worldPosition;
      assert.ok(hand(time).y > hand(0).y + 0.3, `${at}: hand raised`);
      assert.ok(AutoMovieEngineVector3.distance(hand(take.end), hand(0)) < 0.02, `${at}: hand back`);
    }
    assert.deepEqual(refusals, [], "every habit plays");

    const short = play(AutoMovieMotionHumanHabit.checkPhone, {});
    const held = play(AutoMovieMotionHumanHabit.checkPhone, { hold: 2 });
    assert.ok(Math.abs(short.end - held.end - 1) < 0.05, `a 2 s hold is a second shorter: ${short.end} vs ${held.end}`);

    const fanned = play(AutoMovieMotionHumanHabit.fanSelf, {});
    const waved = play(AutoMovieMotionHumanEveryday.gesture, { kind: "wave" });
    const fanHand = (t: number) => fanned.bones("a")(t)[AutoMovieEngineBoneIndex.rightHand]!.worldPosition;
    assert.ok(fanHand(fanned.end / 2).y > fanHand(0).y + 0.3, "the fanning hand is raised");
    assert.ok(fanned.end > waved.end, `six beats outlast the wave's three: ${fanned.end} vs ${waved.end}`);

    const refused = captureRefusal(AutoMovieMotionHumanRefusal, () =>
      play(AutoMovieMotionHumanHabit.photograph, {}).end,
    );
    assert.equal(refused?.kind, "affordance");
  });
});
