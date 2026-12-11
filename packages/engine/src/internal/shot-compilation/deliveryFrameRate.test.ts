import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieCompilePerformShotCameras, IAutoMovieEnginePerformShotGateContext } from "@automovie/interface";

import { deliveryFrameRate } from "./deliveryFrameRate";
import { AutoMovieEngineViolationCollector } from "../validation-diagnostics/AutoMovieEngineViolationCollector";

function run(format: IAutoMovieCompilePerformShotCameras.IProps["frameFormat"]) {
  const out: AutoMovieEngineViolationCollector = new AutoMovieEngineViolationCollector();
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
    const error = out.items[0]!;
    assert.deepEqual([error.kind, error.path, error.value], ["range", "$input.frameFormat.fps", -1]);
  });

  test("locates each invalid term of the delivery clock", (): void => {
    const { out, rate } = run({
      fps: 24,
      frameRate: { numerator: 0, denominator: -1 },
    } as IAutoMovieCompilePerformShotCameras.IProps["frameFormat"]);
    assert.equal(rate, undefined);
    assert.deepEqual(out.items.map(({ path, value }) => [path, value]), [
      ["$input.frameFormat.frameRate.numerator", 0],
      ["$input.frameFormat.frameRate.denominator", -1],
    ]);
  });
});
