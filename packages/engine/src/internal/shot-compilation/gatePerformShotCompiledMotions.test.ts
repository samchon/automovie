import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieCompiledPerformance,
  IAutoMovieConstraintViolation,
  IAutoMovieMotion,
  IAutoMovieSkeleton,
  IAutoMovieViolationAppendItemsSink,
} from "@automovie/interface";

import { createSkeleton } from "../test/archetypes/createSkeleton";
import { joint } from "../test/engine/joint";
import { keyframe } from "../test/engine/keyframe";
import { makeMotion } from "../test/engine/makeMotion";
import { makePose } from "../test/engine/makePose";
import { AutoMovieEngineViolationCollector } from "../validation-diagnostics/AutoMovieEngineViolationCollector";
import { gatePerformShotCompiledMotions } from "./gatePerformShotCompiledMotions";

function sink() {
  const items: IAutoMovieConstraintViolation[] = [];
  const pushed: unknown[][] = [];
  return {
    items,
    pushed,
    push: (...args: unknown[]): void => void pushed.push(args),
  };
}

describe("gatePerformShotCompiledMotions", (): void => {
  test("names each masked drop at its stage action, listing what the region drops", (): void => {
    const out = sink();
    const compiled = {
      performances: {},
      masked: [
        { action: 1, actor: "ada", region: "upperBody", bones: ["leftFoot", "rightFoot"], root: true, expression: false },
        { action: 0, actor: "bo", region: "leftArm", bones: [], root: false, expression: true },
      ],
    } as unknown as IAutoMovieCompiledPerformance;
    gatePerformShotCompiledMotions(
      out as unknown as IAutoMovieViolationAppendItemsSink,
      compiled,
      ["$a[0]", "$a[1]"],
      () => null,
    );
    assert.deepEqual(
      out.pushed.map((args) => [args[1], args[3]]),
      [
        ["$a[1]", "upperBody"],
        ["$a[0]", "leftArm"],
      ],
    );
    assert.match(String(out.pushed[0]![2]), /authors the bones leftFoot, rightFoot and a root displacement, which the "upperBody"/);
    assert.match(String(out.pushed[1]![2]), /authors an expression, which the "leftArm"/);
  });

  test("an actor without a rig is not motion-validated", (): void => {
    const out = sink();
    const compiled = {
      performances: { prop: { id: "p", duration: -1, channels: [] } },
      masked: [],
    } as unknown as IAutoMovieCompiledPerformance;
    gatePerformShotCompiledMotions(out as unknown as IAutoMovieViolationAppendItemsSink, compiled, [], () => null);
    assert.deepEqual(out.items, []);
    assert.deepEqual(out.pushed, []);
  });

  /**
   * @evidence contracts/development/testing.md#independent-expectations The authored elbow is 160 degrees against a declared 150-degree limit, so the overshoot is 10 degrees, and only the rigged actor is validated.
   */
  test("refuses a rigged actor's joint beyond its range beneath the compiled motion", (): void => {
    const out: AutoMovieEngineViolationCollector = new AutoMovieEngineViolationCollector();
    const rig: IAutoMovieSkeleton = createSkeleton();
    const motion: IAutoMovieMotion = makeMotion(
      [
        keyframe(0, makePose([joint("leftLowerArm", { flexion: 150 })])),
        keyframe(1, makePose([joint("leftLowerArm", { flexion: 160 })])),
      ],
      1,
    );
    gatePerformShotCompiledMotions(
      out,
      { masked: [], performances: { dancer: motion, prop: motion } },
      [],
      (node: string): IAutoMovieSkeleton | null => (node === "dancer" ? rig : null),
    );
    assert.deepEqual(
      out.items.map(({ kind, path, overshoot }) => [kind, path, overshoot ?? null]),
      [["rom", '$compiled["dancer"].keyframes[1].pose.joints[0].flexion', 10]],
    );
  });
});
