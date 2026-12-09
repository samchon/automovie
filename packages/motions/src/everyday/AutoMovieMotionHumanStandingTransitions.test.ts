import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { nclose, vclose } from "@automovie/config";
import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineFilmTolerance,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPrepared,
  IAutoMoviePose,
} from "@automovie/interface";

import {
  AutoMovieMotionHumanEvaluator,
  AutoMovieMotionHumanEveryday,
  AutoMovieMotionHumanPosture,
  AutoMovieMotionHumanStandingTransitions,
} from "../index";
import {
  standingTransitionCueSeconds as second,
} from "../internal/test/motions/everyday/standingTransitionCueSeconds";
import { humanFixtureBody } from "../internal/test/motions/humanFixtureBody";
import {
  motionActionContext,
} from "../internal/test/motions/motionActionContext";

describe("everyday historical standing brace plan", () => {
  /**
   * Verify that the historical impact brace establishes a grounded stagger.
   *
   * Scenarios:
   * 1. One foot bears while the other steps back. Both bear from the set cue.
   * 2. The front ankle holds and the rear ankle moves back by the performer's
   *    drawn stagger, about 30 % of leg length.
   *
   * @evidence contracts/development/common.md#meaningful-documentation Names the brace's swing support, stride and set cue.
   * @evidence contracts/development/testing.md#behavioral-verification Reads contact windows and displayed ankles from the public brace.
   * @evidence contracts/development/testing.md#independent-expectations The front plant fixes its ankle and the performer's drawn stagger, in leg lengths, sets the rear ankle displacement at set.
   */
  test("Verify that the historical impact brace establishes a grounded stagger", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const entry = motionActionContext(body, {});
    const braced: IAutoMovieMotionHumanPrepared =
      AutoMovieMotionHumanStandingTransitions.braceForImpact(entry);
    const impact: IAutoMovieMotionHumanPrepared =
      AutoMovieMotionHumanEveryday.brace({
        ...entry,
        params: { kind: "impact" },
      });
    const set: number = second(braced, "set");
    assert.ok(nclose(set, second(impact, "set")));
    assert.ok(nclose(set, 0.5));
    assert.ok(nclose(braced.end, 1.5));
    assert.deepEqual(braced.interrupts.stand?.[0]?.window, { start: 0, end: 1 });

    function bearing(t: number): string[] {
      const u: number = t / braced.end;
      return braced.contacts
        .filter(({ kind, support, start, end }) =>
          kind === "plant" && support.kind === "ground" && start <= u && u <= end,
        )
        .map(({ part }): string => part);
    }
    const midSwing: readonly string[] = bearing(set / 2);
    assert.equal(midSwing.length, 1);
    const front: AutoMovieHumanSide = midSwing[0] === "leftFoot"
      ? "left"
      : "right";
    const rear: AutoMovieHumanSide = front === "left" ? "right" : "left";
    assert.deepEqual(midSwing, [`${front}Foot`]);
    assert.deepEqual(
      bearing(set).sort((a: string, b: string): number =>
        a < b ? -1 : a > b ? 1 : 0,
      ),
      ["leftFoot", "rightFoot"],
    );

    const read = AutoMovieMotionHumanEvaluator.prepareRead(body, braced);
    const display = AutoMovieMotionHumanPosture.prepareDisplay(
      body,
      entry.entry.pose,
    );
    function pose(t: number): IAutoMoviePose {
      return display(read(t, [], undefined, entry.entry.posture));
    }
    const from = body.poseResolution.resolveMap(pose(0));
    const to = body.poseResolution.resolveMap(pose(set));
    const frontIndex: number = AutoMovieEngineBoneIndex[`${front}Foot`];
    const rearIndex: number = AutoMovieEngineBoneIndex[`${rear}Foot`];
    const tolerance: number = AutoMovieEngineFilmTolerance.SITE;
    assert.ok(
      vclose(
        to[frontIndex]!.worldPosition,
        from[frontIndex]!.worldPosition,
        tolerance,
      ),
    );
    // The stagger is this performer's own draw, in leg lengths.
    const stagger: number | undefined = braced.variations.find(({ key }) => key === "brace.stagger")?.value;
    assert.ok(stagger !== undefined, "the brace reports its drawn stagger");
    const backward: number = from[rearIndex]!.worldPosition.z - to[rearIndex]!.worldPosition.z;
    assert.ok(
      nclose(backward, stagger * (body.measure.thigh + body.measure.shank), tolerance),
      `the rear foot steps back ${backward} m for a stagger of ${stagger} leg lengths`,
    );
  });
});
