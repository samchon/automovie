import type {
  IAutoMovieActionCall,
  IAutoMovieBlocking,
  IAutoMovieEnginePerformShotGateContext,
  IAutoMoviePerformShotFrameJob,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { gatePerformShotBlocking } from "./gatePerformShotBlocking";

function run(blocking: object, actions: object[] = [], frames: object[] = []): [unknown, unknown][] {
  const items: [unknown, unknown][] = [];
  const context = {
    performance: { beat: "b1", duration: 4 },
    base: "$input.actions",
    out: { items, push: (_: unknown, path: unknown, __: unknown, value: unknown): void => void items.push([path, value]) },
  } as unknown as IAutoMovieEnginePerformShotGateContext;
  gatePerformShotBlocking(
    context,
    { beat: "b1", analysis: "", rationale: "", duration: 4, actors: [], camera: { framing: "medium", move: "static", on: { kind: "point", point: { x: 0, y: 0, z: 0 } } }, ...blocking } as IAutoMovieBlocking,
    actions as IAutoMovieActionCall[],
    frames as IAutoMoviePerformShotFrameJob[],
  );
  return items;
}

const walk = { verb: "locomote", actor: "ada", start: 1, duration: 2 };

describe("gatePerformShotBlocking", (): void => {
  test("a matching beat, duration and static camera without frames passes", (): void => {
    assert.deepEqual(run({}), []);
  });

  test("the beat and a duration beyond 1e-6 must match the performance", (): void => {
    assert.deepEqual(run({ beat: "b2", duration: 4 + 2e-6 }), [
      ["$input.beat", "b1"],
      ["$input.duration", 4],
    ]);
    assert.deepEqual(run({ duration: 4 + 5e-7 }), []);
  });

  test("each anchor instant must lie inside an action of its actor, within 1e-9", (): void => {
    const actors = [{ node: "ada", anchors: [{ cue: "mark", t: 3 + 5e-10 }, { cue: "late", t: 3.5 }] }];
    assert.deepEqual(run({ actors }, [walk]), [["$input.actions", 3.5]]);
    assert.deepEqual(run({ actors }, [{ ...walk, actor: "bo" }]), [
      ["$input.actions", 3 + 5e-10],
      ["$input.actions", 3.5],
    ]);
  });

  test("a moving camera needs a frame action, whose framing and move must match", (): void => {
    assert.deepEqual(run({ camera: { framing: "medium", move: "dolly" } }), [["$input.actions", "dolly"]]);
    const frames = [{ index: 2, action: { framing: "close", move: "static" } }];
    assert.deepEqual(run({ camera: { framing: "medium", move: "dolly" } }, [], frames), [
      ["$input.actions[2].framing", "close"],
      ["$input.actions[2].move", "static"],
    ]);
  });
});
