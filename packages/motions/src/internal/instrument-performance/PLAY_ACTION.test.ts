import { nclose } from "@automovie/config";
import type {
  IAutoMovieMotionError,
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanInterruptRow,
  IAutoMovieMotionHumanPhases,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieMotionHumanPhases } from "../../primitives/human/authoring/timing/AutoMovieMotionHumanPhases";
import { prepareHumanPart } from "../action-preparation/prepareHumanPart";
import { toHumanMotionError } from "../human-refusal-diagnostics/toHumanMotionError";
import { PLANNED_EVENTS_ON_REFUSAL } from "../part-composition/PLANNED_EVENTS_ON_REFUSAL";
import { motionCompilerEntry } from "../test/motions/motionCompilerEntry";
import { requireMotionValue } from "../test/motions/requireMotionValue";
import { PLAY_ACTION } from "./PLAY_ACTION";
import type { PlayPhase } from "./PlayPhase";

test("one play law reads each outcome once and publishes an independent recovery cut", async (): Promise<void> => {
  type Outcome = IAutoMovieMotionHumanAuthoring.IPartOutcome;
  const context: IAutoMovieMotionHumanActionContext = await motionCompilerEntry();
  const phases: IAutoMovieMotionHumanPhases<PlayPhase | "start" | "end"> =
    requireMotionValue(AutoMovieMotionHumanPhases.sequenceResult<PlayPhase>(context, {
      phases: [
        { name: "approach", length: 1, fixed: true, event: false },
        { name: "play", length: 1, fixed: true },
        { name: "recover", length: 1, fixed: true, event: false },
      ],
    }));
  const names: string[] = ["note1", "support", "down1"];
  const parts: Outcome[] = names.map((name: string, i: number): Outcome =>
    prepareHumanPart({ events: [{ name, time: 1 + i / 4 }] }));
  const failure: IAutoMovieMotionError = toHumanMotionError({
    kind: "parameter", axis: "pedal", value: 2, reason: "Excess travel.", fix: "Shorten the press.",
  });
  let previous: IAutoMovieMotionHumanInterruptRow | undefined;
  for (const count of [1, 3, 2, -3, 3, 1]) {
    const order: number[] = [];
    function* passage(): Generator<Outcome> {
      for (let i: number = 0; i < Math.abs(count); ++i) {
        order.push(i);
        yield count < 0 && i === 2
          ? { success: false, value: null, errors: [failure] }
          : parts[i]!;
      }
    }
    const result: ReturnType<typeof PLAY_ACTION> = PLAY_ACTION(context, {
      clocks: [phases],
      tails: [{ [Symbol.iterator]: passage }],
    });
    assert.deepEqual(order, [0, 1, 2].slice(0, Math.abs(count)));
    assert.ok(result.value !== null);
    const events: string[] = result.value.events.map((event: IAutoMovieMotionEvent): string => event.name);
    assert.equal(result.success, count > 0);
    if (!result.success) {
      assert.equal(result.errors[0], failure);
      assert.deepEqual(events, ["note1", "support"]);
      assert.equal(result.value.decisive, undefined);
      assert.equal(result.value.interrupts.any, undefined);
      const planned: readonly IAutoMovieMotionEvent[] =
        Object.getOwnPropertyDescriptor(result.value, PLANNED_EVENTS_ON_REFUSAL)!.value;
      assert.deepEqual(planned.map((event: IAutoMovieMotionEvent): string => event.name), ["play"]);
      continue;
    }
    assert.deepEqual(events, ["play", ...names.slice(0, count)]);
    assert.equal(result.value.decisive, "note1");
    const cut: IAutoMovieMotionHumanInterruptRow = result.value.interrupts.any![0]!;
    assert.notEqual(cut, previous);
    assert.notEqual(cut.window, previous?.window);
    assert.equal(cut.kind, "inertialize");
    assert.equal(cut.window.start, "recover");
    assert.ok(typeof cut.window.end === "number" && nclose(cut.window.end, 1, 0));
    assert.ok(typeof cut.entry === "number" && nclose(cut.entry, 0, 0));
    cut.kind = "redirect";
    previous = cut;
  }
});
