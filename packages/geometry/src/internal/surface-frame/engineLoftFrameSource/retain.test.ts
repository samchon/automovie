import assert from "node:assert/strict";
import { test } from "vitest";

import { retain } from "./retain";
import type { IAutoMovieLoftChain } from "../../../geometry/loft/IAutoMovieLoftChain";
import type { IAutoMovieLoftSectionFrame } from "../../../geometry/loft/IAutoMovieLoftSectionFrame";
import type { IAutoMovieViewAxis } from "../../../geometry/loft/IAutoMovieViewAxis";
import type { IAutoMovieViewAxisJet } from "../../../geometry/loft/IAutoMovieViewAxisJet";

const frameAt = (y: number): IAutoMovieLoftSectionFrame => ({ origin: [0, y, 0], u: [1, 0, 0], v: [0, 0, 1] });
const STILL: IAutoMovieLoftSectionFrame = { origin: [0, 1, 0], u: [0, 0, 0], v: [0, 0, 0] };
const chain = (): IAutoMovieLoftChain =>
  ({
    name: "c",
    layers: [
      { y: 0, frameSlopes: STILL, frameCurvatures: STILL },
      { y: 2, frameSlopes: STILL, frameCurvatures: STILL },
    ],
  }) as unknown as IAutoMovieLoftChain;

void test("keeps a chain whose axis has no jet", (): void => {
  const c: IAutoMovieLoftChain = chain();
  assert.equal(retain(c, { at: frameAt } as unknown as IAutoMovieViewAxis.IAxis), c);
});

void test("retains the axis jet as each layer's frame and derivatives, with copied source frames", (): void => {
  const axis = {
    at: frameAt,
    jet: (y: number): IAutoMovieViewAxisJet.IJet => ({ value: frameAt(y), first: STILL, second: STILL }),
  } as unknown as IAutoMovieViewAxis.IAxis;
  const result: IAutoMovieLoftChain = retain(chain(), axis);
  const top: IAutoMovieLoftChain.ILayer = result.layers[1]!;
  assert.deepEqual(top.frame, frameAt(2));
  assert.equal(top.frameSlopes, STILL);
  assert.equal(top.frameSource!.axis, axis);
  assert.equal(top.frameSource!.station, 2);
  assert.deepEqual(top.frameSource!.frame, frameAt(2));
  assert.notEqual(top.frameSource!.frame, top.frame);
  assert.deepEqual(top.frameSource!.jet!.first, STILL);
  assert.notEqual(top.frameSource!.jet!.first, STILL);
});

void test("reads the axis frame and drops respline derivatives where the jet is null", (): void => {
  const axis = { at: frameAt, jet: (): null => null } as unknown as IAutoMovieViewAxis.IAxis;
  const bottom: IAutoMovieLoftChain.ILayer = retain(chain(), axis).layers[0]!;
  assert.deepEqual(bottom.frame, frameAt(0));
  assert.equal(bottom.frameSource!.jet, null);
  assert.equal("frameSlopes" in bottom, false);
  assert.equal("frameCurvatures" in bottom, false);
});
