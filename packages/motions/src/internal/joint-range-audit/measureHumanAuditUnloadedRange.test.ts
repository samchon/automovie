import { AutoMovieEngineAnkleDorsiflexion } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanAuditMotion,
  IAutoMovieMotionHumanAuditRange,
  IAutoMovieMotionHumanContactWindow,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "node:test";

import { measureHumanAuditUnloadedRange } from "./measureHumanAuditUnloadedRange";

/** The tolerance of a subtraction, degrees. */
const ROUNDING: number = 1e-9;

/** The reading of nothing past. */
const NONE: IAutoMovieMotionHumanAuditRange.IResult = { overshoot: { value: 0, time: 0, where: "none" }, share: 0 };

describe("measureHumanAuditUnloadedRange", () => {
  /** A second of both ankles dorsiflexed by `flexion`, recording the instants read. */
  function posed(flexion: number): { posed: IAutoMovieMotionHumanAuditRange.IPosed; read: number[] } {
    const read: number[] = [];
    return {
      read,
      posed: {
        end: 1,
        pose: () => (t: number) => {
          read.push(t);
          return {
            skeleton: "humanoid",
            root: null,
            joints: (["leftFoot", "rightFoot"] as const).map((bone) => ({ bone, flexion, abduction: 0, twist: null })),
          };
        },
      },
    };
  }

  /** A second with the right foot planted throughout and the left until `left`. */
  function planted(
    left: number,
    support: IAutoMovieMotionHumanContactWindow.ISupport = { kind: "ground" },
  ): IAutoMovieMotionHumanAuditMotion {
    return {
      end: 1,
      bones: () => () => [],
      segments: () => [
        {
          name: "stand",
          offset: 0,
          entryTime: 0,
          end: 1,
          plan: {
            end: 1,
            contacts: [
              { part: "leftFoot", kind: "plant", start: 0, end: left, support },
              { part: "rightFoot", kind: "plant", start: 0, end: 1, support: { kind: "ground" } },
            ],
          },
        },
      ],
    };
  }

  test("reads a lifted foot past the unloaded limit, and only at the instants some foot is lifted", () => {
    const { posed: thirty, read } = posed(30);
    const lifted = measureHumanAuditUnloadedRange(planted(0.5), thirty, "a", 4);
    assert.equal(lifted.overshoot.where, "leftFoot flexion unloaded");
    assert.equal(lifted.overshoot.time, 0.5);
    assert.ok(Math.abs(lifted.overshoot.value - (30 - AutoMovieEngineAnkleDorsiflexion.unloaded)) <= ROUNDING);
    assert.ok(Math.abs(lifted.share - 0.6) <= ROUNDING);
    assert.deepEqual(read, [0.5, 0.75, 1]);
  });

  test("reads a lifted foot at the unloaded limit as within it", () => {
    assert.deepEqual(
      measureHumanAuditUnloadedRange(planted(0.5), posed(AutoMovieEngineAnkleDorsiflexion.unloaded).posed, "a", 4),
      NONE,
    );
  });

  test("reads no pose while both feet are planted, on the ground or on a prop that bears one", () => {
    for (const support of [{ kind: "ground" }, { kind: "prop", subject: "stirrup" }] as const) {
      const { posed: thirty, read } = posed(30);
      assert.deepEqual(measureHumanAuditUnloadedRange(planted(1, support), thirty, "a", 4), NONE);
      assert.deepEqual(read, []);
    }
  });
});
