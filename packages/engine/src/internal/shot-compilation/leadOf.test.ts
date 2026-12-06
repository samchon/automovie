import type {
  IAutoMovieActionSynthesizer,
  IAutoMovieEnginePerformShotActionPlan,
  IAutoMovieEnginePerformShotGateContext,
  IAutoMoviePerformShotLaunchJob,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { leadOf } from "./leadOf";

const target: IAutoMovieVector3 = { x: 1, y: 2, z: 3 };
const never: IAutoMovieActionSynthesizer = (): never => {
  throw new Error("a static aim never synthesizes");
};
const rotations: ReadonlyMap<string, IAutoMovieQuaternion> = new Map();

const job = (at: object, targetNode: string | null): IAutoMoviePerformShotLaunchJob =>
  ({ action: { at }, target, targetNode }) as unknown as IAutoMoviePerformShotLaunchJob;

const context = (
  targetAt?: (at: unknown, seconds: number) => IAutoMovieVector3 | undefined,
): IAutoMovieEnginePerformShotGateContext =>
  ({ targetAt, nodePositions: new Map() }) as unknown as IAutoMovieEnginePerformShotGateContext;

const plan = (stageActions: object[]): IAutoMovieEnginePerformShotActionPlan =>
  ({ stageActions }) as unknown as IAutoMovieEnginePerformShotActionPlan;

describe("leadOf", (): void => {
  test("a bone aim follows the target reader and falls back to the launch target", (): void => {
    const at = { kind: "bone", actor: "ada", bone: "head" };
    const reads: unknown[][] = [];
    const lead = leadOf(
      context((where, seconds) => {
        reads.push([where, seconds]);
        return seconds < 1 ? { x: seconds, y: 0, z: 0 } : undefined;
      }),
      plan([]),
      job(at, "ada"),
      never,
      rotations,
    );
    assert.deepEqual(lead!(0.5), { x: 0.5, y: 0, z: 0 });
    assert.equal(lead!(2), target);
    assert.deepEqual(reads, [
      [at, 0.5],
      [at, 2],
    ]);
  });

  test("a bone aim without a target reader takes the node path", (): void => {
    assert.equal(leadOf(context(), plan([]), job({ kind: "bone" }, null), never, rotations), undefined);
  });

  test("an aim without a target node is static", (): void => {
    assert.equal(leadOf(context(), plan([]), job({ kind: "point" }, null), never, rotations), undefined);
  });

  test("a target node that never locomotes is static", (): void => {
    const actions = [
      { verb: "gesture", actor: "cart", start: 0, duration: 1 },
      { verb: "locomote", actor: "ada", start: 0, duration: 1 },
      { verb: "locomote", actor: ["bo", "ada"], start: 0, duration: 1 },
    ];
    assert.equal(leadOf(context(), plan(actions), job({ kind: "node" }, "cart"), never, rotations), undefined);
  });
});
