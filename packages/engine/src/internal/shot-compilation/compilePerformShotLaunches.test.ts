import type {
  IAutoMovieActionSynthesizer,
  IAutoMovieEnginePerformShotActionPlan,
  IAutoMovieEnginePerformShotGateContext,
  IAutoMoviePerformShotLaunchJob,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { STANDARD_GRAVITY } from "../physical-gravity/STANDARD_GRAVITY";
import { compilePerformShotLaunches } from "./compilePerformShotLaunches";
import type { IShotSynthesisTable } from "./IShotSynthesisTable";

// Point aims, level and 10 m away: a static aim reads no motion, so the
// synthesizer is never called and no reaction is staged.
const RANGE: number = 10;
const never: IAutoMovieActionSynthesizer = (): never => {
  throw new Error("a point aim never synthesizes");
};

const job = (index: number, start: number, speed: number): IAutoMoviePerformShotLaunchJob =>
  ({
    index,
    action: {
      verb: "launch",
      actor: "ada",
      projectile: "ball",
      at: { kind: "point", point: { x: RANGE, y: 0, z: 0 } },
      speed,
      start,
      duration: 1,
    },
    origin: { x: 0, y: 0, z: 0 },
    target: { x: RANGE, y: 0, z: 0 },
    targetNode: null,
  }) as unknown as IAutoMoviePerformShotLaunchJob;

function run(launches: IAutoMoviePerformShotLaunchJob[]) {
  const items: unknown[][] = [];
  const context = {
    base: "$input.actions",
    performance: { duration: 10 },
    out: { items, push: (...args: unknown[]): void => void items.push(args) },
  } as unknown as IAutoMovieEnginePerformShotGateContext;
  const plan = {
    liveCamera: null,
    stageActions: [],
    stageActionPaths: [],
    frames: [],
    launches,
    attachments: [],
  } as unknown as IAutoMovieEnginePerformShotActionPlan;
  const result = compilePerformShotLaunches(context, plan, new Map() as IShotSynthesisTable, never, new Map());
  return { result, plan, found: items.map((args) => [args[1], args[3]]) };
}

// The flat solution of the level range equation, sin 2θ = g·d / s².
const flight = (speed: number): number => {
  const angle: number = Math.asin((STANDARD_GRAVITY * RANGE) / (speed * speed)) / 2;
  return RANGE / (speed * Math.cos(angle));
};

describe("compilePerformShotLaunches", (): void => {
  test("each flight is shifted to its release and a repeated projectile gets a numbered clip", (): void => {
    const { result, plan, found } = run([job(2, 0, 20), job(5, 3, 20)]);
    assert.deepEqual(found, []);
    assert.deepEqual(
      result.clips.map((clip) => [clip.id, clip.duration]),
      [
        ["trajectory:ball", 10],
        ["trajectory:ball:2", 10],
      ],
    );
    for (const [slot, start] of [0, 3].entries()) {
      const times: number[] = result.clips[slot]!.tracks[0]!.times;
      assert.equal(times[0], start);
      assert.ok(Math.abs(times[times.length - 1]! - (start + flight(20))) < 1e-9);
    }
    assert.deepEqual(
      result.events.map((event) => [event.kind, event.actionIndex, event.target]),
      [
        ["contact", 2, null],
        ["contact", 5, null],
      ],
    );
    assert.deepEqual(plan.stageActions, []);
  });

  test("a speed that cannot cover the range is refused at the speed", (): void => {
    // g·d is about 98 m²/s², beyond 5² = 25.
    const { result, found } = run([job(0, 0, 5)]);
    assert.deepEqual(found, [["$input.actions[0].speed", 5]]);
    assert.deepEqual(result, { clips: [], events: [] });
  });

  test("a flight landing after the shot ends is refused and does not number the next one", (): void => {
    const { result, found } = run([job(0, 9.8, 20), job(1, 1, 20)]);
    assert.deepEqual(found, [["$input.actions[0].speed", 20]]);
    assert.deepEqual(result.clips.map((clip) => clip.id), ["trajectory:ball"]);
  });
});
