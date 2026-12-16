import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanPartCustodyCarry,
  IAutoMovieMotionHumanPhases,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { prepareAuthoredHumanPhaseSequenceResult } from "../../phase-clock/prepareAuthoredHumanPhaseSequenceResult";
import { heldToolContext } from "../../test/motions/heldToolContext";
import { prepareHumanPart } from "../prepareHumanPart";
import { POUR } from "./POUR";

const STAGES: readonly string[] = ["approachStart", "tipStart", "flowStart", "flowEnd", "retreatStart"];

test("the carry precedes the stance, a refused carry keeps the stance without the lip path, and the pour decides at flowStart", async (): Promise<void> => {
  const fixture: heldToolContext.IFixture = await heldToolContext();
  const context: IAutoMovieMotionHumanActionContext = fixture.context({});
  const clock: ReturnType<typeof prepareAuthoredHumanPhaseSequenceResult<string>> =
    prepareAuthoredHumanPhaseSequenceResult<string>(context, {
      phases: STAGES.map((name: string): IAutoMovieMotionHumanPhases.IPhase<string> => ({ name, length: 0.5 })),
    });
  assert.ok(clock.success);

  const refusedOrder: string[] = [];
  const refused: ReturnType<typeof POUR> = POUR(context, {
    clocks: [clock.value],
    get parts(): IAutoMovieMotionHumanAuthoring.IPartOutcome[] {
      refusedOrder.push("stance");
      return [prepareHumanPart({})];
    },
    operands: [{
      type: "custodyPush",
      get props(): never { throw new Error("A mismatched carry must not read its arguments."); },
    }],
    tails: [{
      [Symbol.iterator](): never { throw new Error("A refused carry must not reach the lip path."); },
    }],
  });
  assert.ok(!refused.success);
  assert.deepEqual(refused.errors.map(({ axis }: IAutoMovieMotionError): string => axis), ["operands[0]"]);
  assert.deepEqual(refusedOrder, ["stance"]);

  const order: string[] = [];
  const poured: ReturnType<typeof POUR> = POUR(context, {
    clocks: [clock.value],
    get parts(): IAutoMovieMotionHumanAuthoring.IPartOutcome[] {
      order.push("stance");
      return [prepareHumanPart({})];
    },
    operands: [{
      type: "custodyCarry",
      get props(): IAutoMovieMotionHumanPartCustodyCarry<string>["props"] {
        order.push("carry");
        return { prop: "tool", sides: ["right"], start: "start", end: "end" };
      },
    }],
    tails: [{
      *[Symbol.iterator](): Iterator<IAutoMovieMotionHumanAuthoring.IPartOutcome> {
        order.push("lip");
        yield prepareHumanPart({});
      },
    }],
  });
  assert.deepEqual(order, ["carry", "stance", "lip"]);
  assert.ok(poured.success);
  assert.equal(poured.value.decisive, "flowStart");
});
