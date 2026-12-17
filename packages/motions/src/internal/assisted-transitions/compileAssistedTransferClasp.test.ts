import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanPartHang,
  IAutoMovieMotionHumanPartReachArm,
  IAutoMovieMotionHumanPhases,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieMotionHumanFrame } from "../../primitives/human/authoring/pose/AutoMovieMotionHumanFrame";
import { AutoMovieMotionHumanPhases } from "../../primitives/human/authoring/timing/AutoMovieMotionHumanPhases";
import { motionCompilerEntry } from "../test/motions/motionCompilerEntry";
import { compileAssistedTransferClasp } from "./compileAssistedTransferClasp";
import { EVENTS } from "./prepare-assisted-transfer-role/EVENTS";
import { STEPS } from "./prepare-assisted-transfer-role/STEPS";
import type { Step } from "./prepare-assisted-transfer-role/Step";
import type { TransferInstant } from "./prepare-assisted-transfer-role/TransferInstant";

test("the transfer solves its support once and reads the destination before reaching the helper", async (): Promise<void> => {
  const context: IAutoMovieMotionHumanActionContext = await motionCompilerEntry();
  const timing = AutoMovieMotionHumanPhases.sequenceResult(context, {
    phases: STEPS.map((name: Step): IAutoMovieMotionHumanPhases.IPhase<Step> => ({ name, length: 1, fixed: true })),
    names: EVENTS,
  });
  assert.ok(timing.success);
  const feet: IAutoMovieMotionHumanBase.IHold[] = [];
  for (const side of ["left", "right"] as const) {
    const sole = AutoMovieMotionHumanFrame.prepareAt(context, {
      target: { type: "site", site: side === "left" ? "soleLeft" : "soleRight" },
    })(0);
    assert.ok(sole.success);
    feet.push({ effector: { type: "foot", side }, target: { type: "surface", under: sole.value.position } });
  }
  const destination: IAutoMovieMotionHumanBase = { kind: "seated", seat: { at: { x: 0, y: 0.4, z: 1 }, yaw: 90 } };
  for (const supported of [false, true]) {
    const reads: string[] = [];
    const result: ReturnType<typeof compileAssistedTransferClasp> = compileAssistedTransferClasp(context, {
      clocks: [timing.value],
      get ends(): IAutoMovieMotionHumanBase { reads.push("seat"); return destination; },
      operands: [
        {
          type: "hang",
          get props(): IAutoMovieMotionHumanPartHang<TransferInstant>["props"] {
            reads.push("support");
            return { stances: supported ? [{ time: "end", holds: feet }] : [] };
          },
        },
        {
          type: "reachArm",
          get props(): IAutoMovieMotionHumanPartReachArm<TransferInstant>["props"] {
            reads.push("reach");
            return {
              side: "right", recourse: [], back: "end",
              stages: [{
                type: "goal", start: "stand", end: "release",
                goal: {
                  effector: { type: "hand", side: "right" }, track: "live",
                  target: {
                    type: "offset", of: { type: "link", link: "chest" },
                    transform: { position: { x: 0, y: 0, z: 10 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
                  },
                },
              }],
            };
          },
        },
        { type: "contact", get props(): never { throw new Error("A refused reach cannot grip the palm."); } },
      ],
    });
    assert.ok(!result.success);
    assert.deepEqual(reads, supported ? ["support", "seat", "reach"] : ["support"]);
    if (supported) {
      assert.equal(result.errors[0]!.axis, "stages[0].goal.target");
      assert.ok(result.value !== null);
      assert.equal(result.value?.ends, destination);
      assert.ok(result.value.contacts.length >= 2);
    } else {
      assert.equal(result.errors[0]!.axis, "stances");
      assert.equal(result.value, null);
    }
  }
});
