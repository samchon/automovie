import type {
  IAutoMovieEnginePerformShotGateContext,
  IAutoMovieGatePerformShotCamera,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { gatePerformShotCamera } from "./gatePerformShotCamera";

function run(cameras: object[], props: object) {
  const items: [unknown, unknown][] = [];
  const out = { items, push: (_: unknown, path: unknown, __: unknown, value: unknown): void => void items.push([path, value]) };
  const context = {
    staged: { scene: { cameras } },
    performance: { beat: "b1" },
    nodeIds: new Set<string>(),
    nodePositions: new Map(),
    formationPoints: new Map(),
    formationById: new Map(),
    skeleton: () => null,
    out,
  } as unknown as IAutoMovieEnginePerformShotGateContext;
  const result = gatePerformShotCamera(context, props as IAutoMovieGatePerformShotCamera.IProps);
  return { items, result };
}

describe("gatePerformShotCamera", (): void => {
  test("a stage without a camera cannot elect a live camera", (): void => {
    const { items, result } = run([], { frames: [], liveCamera: null, coverage: [] });
    assert.deepEqual(items, [["$input", "b1"]]);
    assert.deepEqual(result, { liveCamera: null, coverageJobs: [] });
  });

  test("without a named live camera the first staged camera is elected", (): void => {
    const { items, result } = run([{ id: "wide" }, { id: "close" }], { frames: [], liveCamera: null, coverage: [] });
    assert.deepEqual(items, []);
    assert.equal(result.liveCamera, "wide");
  });

  test("a named live camera is kept, and with no frames or coverage no camera is framed", (): void => {
    const { items, result } = run([{ id: "wide" }, { id: "close" }], { frames: [], liveCamera: "close", coverage: [] });
    assert.deepEqual(items, []);
    assert.deepEqual(result, { liveCamera: "close", coverageJobs: [] });
  });
});
