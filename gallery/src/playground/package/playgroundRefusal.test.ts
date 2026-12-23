import type { IAutoMovieError, IAutoMovieMotionError } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IPlaygroundRefusal } from "../structures/IPlaygroundRefusal";
import { PlaygroundConstraintRefusal } from "./PlaygroundConstraintRefusal";
import { playgroundRefusal } from "./playgroundRefusal";

/** A motion finding with only the fields a refusal reads set. */
function finding(
  performer: string,
  act: string,
  instance: number,
  more: Partial<IAutoMovieMotionError> = {},
): IAutoMovieMotionError {
  return {
    domain: "motion",
    kind: "reach",
    severity: "error",
    path: "$input.composition",
    value: 0.0441,
    expected: "a reachable site",
    reason: `${act} cannot reach its site`,
    fix: "Move the site nearer.",
    performer,
    act,
    instance,
    axis: "target",
    feasible: null,
    ...more,
  };
}

/** An anchor reader that waits on an action the performance dropped. */
function waiting(
  performer: string,
  act: string,
  instance: number,
  cause: IAutoMovieMotionError.IDroppedAction,
): IAutoMovieMotionError {
  return finding(performer, act, instance, {
    kind: "participant",
    axis: "of",
    value: `${cause.performer}:${cause.anchor ?? cause.act}`,
    reason: `nothing is anchored ${cause.performer}:${cause.anchor ?? cause.act}`,
    fix: "Compose it earlier.",
    causedBy: cause,
  });
}

/**
 * A playground refusal keeps the SDK's findings as they came and leads its
 * text with the first refusal no other refusal caused.
 *
 * The findings are shaped as the car trip, left-luggage and drop-test takes
 * report them: anonymous object keys waiting on a dropped entry, a named
 * consumer waiting on another performer's dropped hand-off, and the dropped
 * actions' own refusals later in the list.
 */
describe("playground refusal", () => {
  /**
   * Five distinct anonymous waits on the driver's dropped entry, then the
   * entry's own refusals in film order.
   *
   * 1. The raw findings and warnings are the given arrays, order and
   *    duplicates intact.
   * 2. The representative fields name the driver's first entry refusal.
   * 3. The text lists the entry's refusals first, then the five identical
   *    anonymous waits once, counted, naming the dropped entry to repair
   *    instead of composing anything earlier.
   */
  test("leads with the independent refusal and counts identical anonymous waits", () => {
    const cause: IAutoMovieMotionError.IDroppedAction = { performer: "drv", act: "getIn", instance: 1 };
    const waits: IAutoMovieMotionError[] = Array.from({ length: 5 }, () => waiting("", "", 0, cause));
    const entries: IAutoMovieMotionError[] = Array.from({ length: 3 }, (_, attempt: number) =>
      finding("drv", "getIn", 1, { value: 0.01 * (attempt + 1) }));
    const warnings: IAutoMovieError[] = [finding("drv", "rideSeated", 1, { severity: "warning" })];
    const errors: IAutoMovieError[] = [...waits, ...entries];
    const refusal: IPlaygroundRefusal = playgroundRefusal(errors, warnings);

    assert.equal(refusal.errors, errors);
    assert.equal(refusal.warnings, warnings);
    assert.equal(new Set(refusal.errors).size, 8);
    assert.deepEqual(
      [refusal.kind, refusal.performer, refusal.act, refusal.instance, refusal.axis, refusal.value],
      ["reach", "drv", "getIn", 1, "target", 0.01],
    );
    const lines: string[] = refusal.message.split("\n");
    assert.equal(lines.length, 4);
    assert.match(lines[0]!, /^drv\.getIn#1 target: getIn cannot reach its site\./);
    assert.match(lines[3]!, /^of: drv:getIn is unavailable because drv\.getIn#1 could not publish drv:getIn\. Repair that action first\. \(5 references\)$/);
    assert.doesNotMatch(refusal.message, /Compose it earlier/);
  });

  /**
   * A named consumer waiting on another performer's dropped hand-off.
   *
   * 1. The representative is the put-down that dropped, though the waiting
   *    pick-up comes first in film order.
   * 2. Two identical waits of one named consumer stay two lines: only
   *    anonymous waits are counted together.
   * 3. Without a recorded cause, a wait keeps the SDK's own repair.
   */
  test("names the dropped hand-off and keeps every named or uncaused wait", () => {
    const cause: IAutoMovieMotionError.IDroppedAction = {
      performer: "att", act: "putDown", instance: 1, anchor: "ll-set",
    };
    const pickUp: IAutoMovieMotionError = waiting("trv", "pickUp", 1, cause);
    const again: IAutoMovieMotionError = waiting("trv", "pickUp", 1, cause);
    const dropped: IAutoMovieMotionError = finding("att", "putDown", 1);
    const uncaused: IAutoMovieMotionError = finding("cam", "operate", 2, {
      kind: "participant",
      axis: "of",
      reason: "nothing is anchored cam:frame",
      fix: "Compose it earlier.",
    });
    const errors: IAutoMovieError[] = [pickUp, again, dropped, uncaused];
    const refusal: IPlaygroundRefusal = playgroundRefusal(errors);

    assert.equal(refusal.errors, errors);
    assert.deepEqual([refusal.performer, refusal.act, refusal.instance], ["att", "putDown", 1]);
    const lines: string[] = refusal.message.split("\n");
    assert.deepEqual(lines.map((line: string): string => line.split(" ")[0]!), [
      "att.putDown#1", "cam.operate#2", "trv.pickUp#1", "trv.pickUp#1",
    ]);
    assert.match(lines[1]!, /Compose it earlier\.$/);
    for (const line of lines.slice(2))
      assert.match(line, /^trv\.pickUp#1 of: att:ll-set is unavailable because att\.putDown#1 could not publish ll-set\. Repair that action first\.$/);
  });

  /**
   * Findings made while a frame is read, whose request supplied no path.
   *
   * 1. Every line names the limb, the joint and the axis from the segments.
   * 2. A range or reach line ends with its number, and a value of another
   *    kind or type stays out of the text.
   * 3. The sample observer keeps two joints apart and drops a joint it has
   *    seen in an earlier frame.
   */
  test("names the joint and the excess of a finding without a path", () => {
    const joint = (kind: string, value: unknown, ...segments: string[]): IAutoMovieError => ({
      domain: "compiler", severity: "error", producer: "motion.fit", kind, path: "", segments, value, sources: [], iterations: [],
      expected: "an admitted joint angle", reason: "The fitted joint exceeds its range.", fix: "Provide an admitted joint angle.",
    });
    const errors: IAutoMovieError[] = [];
    const observe = PlaygroundConstraintRefusal.prepareSampleObserver(errors, []);
    observe(joint("range", 12.3456789, "leftArm", "leftLowerArm", "twist"));
    observe(joint("range", 3, "leftArm", "leftHand", "flexion"));
    observe(joint("range", 14, "leftArm", "leftLowerArm", "twist"));
    observe(joint("reach", { metres: 1 }, "leftArm", "point"));
    observe(joint("timing", 2, "leftArm", "start"));
    const refusal: IPlaygroundRefusal = playgroundRefusal(errors);

    assert.equal(refusal.axis, "leftArm.leftLowerArm.twist");
    const text: string = "The fitted joint exceeds its range. Provide an admitted joint angle.";
    assert.deepEqual(refusal.message.split("\n"), [
      `leftArm.leftLowerArm.twist: ${text} (value 12.3457)`,
      `leftArm.leftHand.flexion: ${text} (value 3)`,
      `leftArm.point: ${text}`,
      `leftArm.start: ${text}`,
    ]);
  });
});
