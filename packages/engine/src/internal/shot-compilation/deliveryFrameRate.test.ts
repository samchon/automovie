import type { IAutoMovieCompilePerformShotCameras, IAutoMovieEnginePerformShotGateContext } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { deliveryFrameRate } from "./deliveryFrameRate";

function sink(): { items: unknown[][]; push: (...args: unknown[]) => void } {
  const items: unknown[][] = [];
  return { items, push: (...args: unknown[]): void => void items.push(args) };
}

function run(format: IAutoMovieCompilePerformShotCameras.IProps["frameFormat"]) {
  const out = sink();
  const rate = deliveryFrameRate({ out } as unknown as IAutoMovieEnginePerformShotGateContext, format);
  return { out, rate };
}

describe("deliveryFrameRate", (): void => {
  test("no format or no fps gives no rate and no fault", (): void => {
    for (const format of [undefined, {}] as IAutoMovieCompilePerformShotCameras.IProps["frameFormat"][]) {
      const { out, rate } = run(format);
      assert.equal(rate, undefined);
      assert.equal(out.items.length, 0);
    }
  });

  test("resolves an integral rate", (): void => {
    const { out, rate } = run({ fps: 24 } as IAutoMovieCompilePerformShotCameras.IProps["frameFormat"]);
    assert.equal(out.items.length, 0);
    assert.notEqual(rate, undefined);
  });

  test("an unresolvable rate is a range fault on fps", (): void => {
    const { out, rate } = run({ fps: -1 } as IAutoMovieCompilePerformShotCameras.IProps["frameFormat"]);
    assert.equal(rate, undefined);
    assert.deepEqual([out.items[0]![0], out.items[0]![1], out.items[0]![3]], ["range", "$input.frameFormat.fps", -1]);
  });
});
