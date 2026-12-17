import { nclose } from "@automovie/config";
import { AutoMovieCoreGravity } from "@automovie/core";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPhases,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieMotionHumanPhases } from "../../../primitives/human/authoring/timing/AutoMovieMotionHumanPhases";
import { flightArc } from "../../flight/flightArc";
import { flightPrepareTakeoff } from "../../flight/flightPrepareTakeoff";
import { flightSolve } from "../../flight/flightSolve";
import { motionCompilerEntry } from "../../test/motions/motionCompilerEntry";
import { compileStagedFlight } from "./compileStagedFlight";
import type { IStagedFlight } from "./IStagedFlight";

test("flight consumes one admitted push and keeps it when the arc refuses", async (): Promise<void> => {
  type Instant = "start" | "stance" | "release" | "end";
  const context: IAutoMovieMotionHumanActionContext = await motionCompilerEntry();
  const apex: number = 0.25;
  const release: number = 0.5;
  for (const end of ["end", "release"] as const) {
    const stages: string[] = [];
    const plan: IStagedFlight<object, Instant> = {
      release: "release",
      decisive: "takeoff",
      solve(entry: IAutoMovieMotionHumanActionContext): ReturnType<typeof flightSolve> {
        stages.push("solve");
        return flightSolve(entry, { start: { type: "root" }, end: { type: "root" }, apex });
      },
      sequence(
        entry: IAutoMovieMotionHumanActionContext,
        duration: number,
      ): ReturnType<typeof plan.sequence> {
        stages.push("clock");
        return AutoMovieMotionHumanPhases.sequenceResult<"stance" | "release">(entry, {
          phases: [
            { name: "stance", length: release, fixed: true, event: false },
            { name: "release", length: duration, fixed: true },
          ],
        });
      },
      push(
        entry: IAutoMovieMotionHumanActionContext,
        phases: IAutoMovieMotionHumanPhases<Instant>,
        velocity: IAutoMovieVector3,
      ): ReturnType<typeof flightPrepareTakeoff> {
        stages.push("push");
        return flightPrepareTakeoff<Instant>(entry, { phases, start: "start", time: "release", feet: "both", velocity });
      },
      fly(
        over: IAutoMovieMotionHumanActionContext,
        phases: IAutoMovieMotionHumanPhases<Instant>,
        velocity: IAutoMovieVector3,
        time: number,
      ): ReturnType<typeof flightArc> {
        stages.push("arc");
        assert.ok(nclose(time, release));
        assert.ok(nclose(velocity.y, Math.sqrt(2 * AutoMovieCoreGravity.STANDARD * apex)));
        return flightArc<Instant>(over, { phases, start: "release", end, velocity });
      },
    };
    const prepare: ReturnType<typeof compileStagedFlight<object, Instant>> = compileStagedFlight(plan);
    const result: ReturnType<typeof prepare> = prepare(context);
    assert.deepEqual(stages, ["solve", "clock", "push", "arc"]);
    assert.ok(result.value !== null);
    if (end === "end") {
      assert.ok(result.success);
      assert.ok(nclose(result.value.end, release + Math.sqrt(8 * apex / AutoMovieCoreGravity.STANDARD)));
      assert.equal(result.value.decisive, "takeoff");
    } else {
      assert.ok(!result.success);
      assert.equal(result.errors[0]!.axis, "to");
      assert.ok(nclose(result.value.end, release));
      assert.equal(result.value.decisive, undefined);
    }
  }
});
