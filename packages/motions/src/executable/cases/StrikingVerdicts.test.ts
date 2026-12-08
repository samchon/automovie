import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionEvent,
} from "@automovie/interface";

import type { IMotionCaptureCase } from "../internal/IMotionCaptureCase";
import { StrikingEventVerdicts } from "./StrikingEventVerdicts";
import { StrikingVerdicts } from "./StrikingVerdicts";
import { assertDeepClose } from "../../internal/test/motions/assertDeepClose";

describe("executable striking verdicts", () => {
  /**
   * A strike over 1 to 2 s on a 1 s plan with its events, its contact one of
   * them.
   */
  function timed(
    decisive: string | undefined,
    events: IAutoMovieMotionEvent[],
  ): StrikingVerdicts.ITimed {
    return {
      offset: 1,
      end: 2,
      motion: {
        end: 1,
        events,
        ...(decisive === undefined ? {} : { decisive }),
      },
    };
  }

  /**
   * The striking captures' verdicts: the class of the bone a strike met, the
   * second a strike peaks, a defence's timing class, and the refused late cut.
   *
   * Scenarios:
   *
   * 1. The jaw's eye is the head, the upper chest the trunk, the toes the leg and a
   *    shoulder the guard.
   * 2. A strike planned to contact 0.4 s in peaks at 1.4 s; without a contact its
   *    `shown` event leads its `chamber`.
   * 3. A defence reading the strike at 0.1 s against a contact at 0.4 s, set at 0.5
   *    s, 0.1 s past the contact within half its 0.4 s movement, is late;
   *    declared late and set at 0.8 s it fails.
   * 4. A late redirect refused as a cut into a kick passes; an accepted one fails.
   *
   * @evidence contracts/development/common.md#meaningful-documentation Defines virtual contact classification, peak event precedence, timing verdict and accepted versus refused redirect.
   * @evidence contracts/development/testing.md#behavioral-verification Feeds typed bone names and authored event records to the family verdict helpers, then compares simulated timing and refusal cases.
   * @evidence contracts/development/testing.md#independent-expectations A contact at local 0.4 s on an action beginning at 1 s peaks at 1.4. Explicit motion times give late versus failed, and a refused redirect retains its structured case.
   */
  test("The striking captures' verdicts: the class of the bone a strike met, the second a strike peaks, a defence's timing class, and the refused late cut", () => {
    assert.deepStrictEqual((
        [
          "leftEye",
          "upperChest",
          "leftToes",
          "leftShoulder",
        ] satisfies AutoMovieHumanoidBone[]
      ).map(
        (bone: AutoMovieHumanoidBone): StrikingVerdicts.Class =>
          StrikingVerdicts.classify(bone),
      ), ["head", "trunk", "leg", "guard"], "each bone's class");
    assertDeepClose([
        StrikingVerdicts.peak(timed("impact", [{ name: "impact", time: 0.4 }])),
        StrikingVerdicts.peak(
          timed(undefined, [
            { name: "chamber", time: 0.2 },
            { name: "shown", time: 0.5 },
          ]),
        ),
      ], [1.4, 1.5], "the contact, then the shown event");
    function defence(set: number, outcome?: string): IMotionCaptureCase.IVerdict {
      return StrikingEventVerdicts.defence("b", {
        id: "d1",
        params: outcome === undefined ? {} : { outcome },
        offset: 1,
        end: 2,
        motion: {
          end: 1,
          events: [
            { name: "read", time: 0.1 },
            { name: "contact", time: 0.4 },
            { name: "set", time: set },
          ],
        },
      });
    }
    assert.deepStrictEqual([
        defence(0.5).detail.split(": ")[1]!.split(" ")[0],
        defence(0.8, "late").passed,
      ], ["late", false], "late, and failed against a declared late");
    assert.deepStrictEqual([
        StrikingEventVerdicts.refusal((): never => {
          throw new Error("punch cannot be cut into kick after its chamber");
        }).passed,
        StrikingEventVerdicts.refusal((): number => 1).passed,
      ], [true, false], "the refused cut");
  });
});
