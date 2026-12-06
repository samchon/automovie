import type {
  IAutoMovieActionCall,
  IAutoMovieActionSynthesizer,
  IAutoMovieEnginePerformShotGateContext,
  IAutoMovieMotion,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { gatePerformShotRegionOverlaps } from "./gatePerformShotRegionOverlaps";

// A clip authoring `joints` and, when asked, a root displacement.
const clip = (joints: string[], root: boolean = false): IAutoMovieMotion =>
  ({
    keyframes: [
      { pose: { joints: joints.map((bone) => ({ bone })), root: root ? { x: 0, y: 0, z: 0 } : null }, expression: null },
    ],
  }) as unknown as IAutoMovieMotion;

function run(actions: object[], clips: IAutoMovieMotion[], preexisting: number = 0) {
  const items: unknown[][] = Array.from({ length: preexisting }, () => []);
  const pushed: unknown[][] = [];
  const context = {
    performance: { duration: 10 },
    base: "$input.actions",
    out: { items, push: (...args: unknown[]): void => void pushed.push(args) },
  } as unknown as IAutoMovieEnginePerformShotGateContext;
  const calls: number[] = [];
  const synthesize: IAutoMovieActionSynthesizer = (action) => {
    const index: number = (actions as IAutoMovieActionCall[]).indexOf(action);
    calls.push(index);
    return clips[index] ?? null;
  };
  gatePerformShotRegionOverlaps(context, actions as IAutoMovieActionCall[], synthesize);
  return { pushed, calls };
}

const act = (start: number, duration: number, region: string, actor: string = "ada"): object => ({
  verb: "gesture",
  kind: "wave",
  actor,
  region,
  start,
  duration,
});

describe("gatePerformShotRegionOverlaps", (): void => {
  test("overlapping actions that author a shared bone are refused at the later start", (): void => {
    const { pushed } = run(
      [act(0, 4, "leftArm"), act(2, 4, "leftArm")],
      [clip(["leftUpperArm", "leftLowerArm"]), clip(["leftLowerArm"])],
    );
    assert.deepEqual(pushed.map((args) => [args[1], args[3]]), [["$input.actions[1].start", 2]]);
    assert.match(String(pushed[0]![2]), /both author leftLowerArm after region masking/);
  });

  test("touching or content-disjoint actions pass", (): void => {
    assert.deepEqual(run([act(0, 2, "leftArm"), act(2, 2, "leftArm")], [clip(["leftLowerArm"]), clip(["leftLowerArm"])]).pushed, []);
    assert.deepEqual(run([act(0, 4, "leftArm"), act(1, 4, "rightArm")], [clip(["leftLowerArm"]), clip(["rightLowerArm"])]).pushed, []);
  });

  test("different actors never conflict, and frame actions are not synthesized", (): void => {
    const { pushed, calls } = run(
      [act(0, 4, "leftArm"), act(1, 4, "leftArm", "bo"), { verb: "frame", start: 0, duration: 4 }],
      [clip(["leftLowerArm"]), clip(["leftLowerArm"])],
    );
    assert.deepEqual(pushed, []);
    assert.deepEqual([...calls].sort(), [0, 1]);
  });

  test("an earlier finding skips the gate", (): void => {
    const { pushed, calls } = run(
      [act(0, 4, "leftArm"), act(2, 4, "leftArm")],
      [clip(["leftLowerArm"]), clip(["leftLowerArm"])],
      1,
    );
    assert.deepEqual(pushed, []);
    assert.deepEqual(calls, []);
  });
});
