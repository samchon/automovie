import type { AutoMovieHumanoidBone, IAutoMovieCompilerMotion } from "@automovie/interface";
import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { StrikingEventVerdicts } from "./StrikingEventVerdicts";
import { StrikingVerdicts } from "./StrikingVerdicts";

describe("executable striking verdicts", () => {
  /**
   * The parts a strike can meet.
   *
   * Scenarios:
   *
   * 1. The eye belongs to the head, the upper chest to the trunk, a shoulder and
   *    a hand to the guard, the upper leg to the thigh and the toes to the shin.
   */
  test("Each bone has the class a strike on it is judged by", () => {
    const bones: readonly AutoMovieHumanoidBone[] = [
      "leftEye", "upperChest", "leftShoulder", "rightHand", "leftUpperLeg", "leftToes",
    ];
    assert.deepStrictEqual(bones.map(StrikingVerdicts.classify),
      ["head", "trunk", "guard", "guard", "thigh", "shin"]);
  });

  /**
   * The gap between two convex parts from their extents along shared
   * directions.
   *
   * Scenarios:
   *
   * 1. Parts apart along one direction and overlapping along the other are apart
   *    by the first gap, whichever is named first.
   * 2. Parts that overlap along every direction have a negative gap, the least
   *    overlap.
   */
  test("The widest gap along the shared directions separates two parts", () => {
    const fist: StrikingVerdicts.Extents = [{ min: 0, max: 1 }, { min: 0, max: 1 }];
    const apart: StrikingVerdicts.Extents = [{ min: 1.2, max: 2 }, { min: 0.5, max: 2 }];
    assert.ok(nclose(StrikingVerdicts.separation(fist, apart), 0.2, 1e-12));
    assert.ok(nclose(StrikingVerdicts.separation(apart, fist), 0.2, 1e-12));
    const overlapping: StrikingVerdicts.Extents = [{ min: 0.9, max: 2 }, { min: 0.5, max: 2 }];
    assert.ok(nclose(StrikingVerdicts.separation(fist, overlapping), -0.1, 1e-12));
  });

  /**
   * A defence is classed by where it stands at the attacker's impact.
   *
   * Scenarios:
   *
   * 1. Read at 0.1 s and set at 0.4 s, it is in time against an impact at 0.4 s,
   *    late against one at 0.3 s and fails against one at 0.2 s.
   * 2. A promised outcome fails on any other class, and a defence that never
   *    moves fails without a promise.
   */
  test("A defence is in time, late or failed by its state at the impact", () => {
    const at = (impact: number): StrikingEventVerdicts.IDefence => ({ read: 0.1, set: 0.4, impact });
    assert.deepStrictEqual([0.4, 0.3, 0.2].map((impact) => StrikingEventVerdicts.classify(at(impact))),
      ["inTime", "late", "fail"]);
    assert.strictEqual(StrikingEventVerdicts.defence("cover", at(0.4), "inTime").passed, true);
    assert.strictEqual(StrikingEventVerdicts.defence("cover", at(0.3), "inTime").passed, false);
    assert.strictEqual(StrikingEventVerdicts.defence("cover", { read: 0.4, set: 0.4, impact: 0.5 }).passed, false);
  });

  /**
   * A late cut must be refused for its time alone.
   *
   * Scenarios:
   *
   * 1. A timing finding of the interruption passes.
   * 2. An accepted cut, another finding of the interruption and a timing finding
   *    of another service fail.
   */
  test("Only a refusal on the cut's time passes a late cut", () => {
    function finding(producer: string, kind: string): IAutoMovieCompilerMotion.IFinding {
      return {
        domain: "compiler", severity: "error", producer, kind, path: "", segments: [], value: 0.4,
        expected: "", reason: "", fix: "", sources: [], iterations: [],
      };
    }
    const passed = (errors: readonly IAutoMovieCompilerMotion.IFinding[] | null): boolean =>
      StrikingEventVerdicts.lateCut("late", errors).passed;
    assert.strictEqual(passed([finding("motion.interruption", "timing")]), true);
    assert.strictEqual(passed(null), false);
    assert.strictEqual(passed([]), false);
    assert.strictEqual(passed([finding("motion.interruption", "constraint")]), false);
    assert.strictEqual(passed([finding("motion.schedule", "timing")]), false);
  });
});
