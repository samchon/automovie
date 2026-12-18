import assert from "node:assert/strict";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanFlightCourse,
  IAutoMovieMotionHumanPrepared,
} from "@automovie/interface";
import { test } from "vitest";

import { AutoMovieMotionCompiler } from "../../../primitives/compiler/AutoMovieMotionCompiler";
import { AutoMovieMotionHumanFlight } from "../../../primitives/human/authoring/locomotion/AutoMovieMotionHumanFlight";
import { AutoMovieMotionHumanAerial } from "../../../templates/locomotion/airborne/AutoMovieMotionHumanAerial";
import { standingPerformanceState } from "../../test/motions/standingPerformanceState";
import { prepareBuiltinMotion } from "../prepareBuiltinMotion";

test("a chained group lays each flight over the push before it, as a part over it does", async (): Promise<void> => {
  const { context } = await standingPerformanceState();
  const launch: IAutoMovieMotionHumanFlightCourse = { type: "course", apex: 0.3 };
  const arc = AutoMovieMotionHumanFlight.arc<"push" | "flight" | "end">({
    start: "flight", end: "end", launch, landing: "feet",
  });
  const chained = prepareBuiltinMotion<"push" | "flight", "touchdown">(() =>
    AutoMovieMotionCompiler.human<"push" | "flight", "touchdown">({
      type: "human",
      timing: { type: "input" },
      base: { type: "input", operation: "flightTakeoff", index: 0 },
      parts: [{ type: "inputs", index: 0, over: [0], chained: true }],
      policy: { decisive: "takeoff" },
    }));
  const grouped = chained(context as IAutoMovieMotionHumanActionContext<never>, {
    timing: {
      phases: [
        { name: "push", length: 0.5, event: false },
        { name: "flight", length: { type: "operation", operation: arc } },
      ],
      names: { end: "touchdown" },
    },
    operands: [AutoMovieMotionHumanFlight.takeoff({ start: "start", time: "flight", feet: "both", launch })],
    groups: [[arc]],
  });
  const part = AutoMovieMotionHumanAerial.jump({ ...context, params: { apex: 0.3, push: 0.5 } });
  assert.ok(grouped.success, JSON.stringify(grouped.success ? null : grouped.errors));
  assert.ok(part.success, JSON.stringify(part.success ? null : part.errors));
  const ends = (motion: IAutoMovieMotionHumanPrepared): [number, number] => [
    motion.end,
    motion.events.find((event) => event.name === "apex")!.time,
  ];
  assert.deepEqual(ends(grouped.value), ends(part.value));
});
