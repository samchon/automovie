import type { IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IPreparedPhysicalInertiaFactor } from "../physical-inertia/IPreparedPhysicalInertiaFactor";
import type { IAirborneNativeHistory } from "./IAirborneNativeHistory";
import type { IAirborneOwnedInstant } from "./IAirborneOwnedInstant";
import { constantAirborneFactor } from "./constantAirborneFactor";
import { declareConstantAirborneFactor } from "./constant-airborne-factor/declareConstantAirborneFactor";

const instant = (): IAirborneOwnedInstant => ({
  inertia: { moments: { x: 2, y: 2, z: 2 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
  relative: { x: 0, y: 0, z: 0 },
});
const sphere = (): IPreparedPhysicalInertiaFactor => ({
  apply: (v: IAutoMovieVector3): IAutoMovieVector3 => ({ x: 2 * v.x, y: 2 * v.y, z: 2 * v.z }),
  solve: (v: IAutoMovieVector3): IAutoMovieVector3 => ({ x: v.x / 2, y: v.y / 2, z: v.z / 2 }),
});

describe("constantAirborneFactor", (): void => {
  test("lends the factor over any forward interval inside the covered span", (): void => {
    const factor: IPreparedPhysicalInertiaFactor = sphere();
    const history = declareConstantAirborneFactor((): IAirborneOwnedInstant => instant(), factor, { start: 0, end: 2 });
    assert.equal(constantAirborneFactor(history, 0, 2), factor);
    assert.equal(constantAirborneFactor(history, 0.5, 1), factor);
  });

  test("lends nothing past the span or over an empty interval", (): void => {
    const history = declareConstantAirborneFactor((): IAirborneOwnedInstant => instant(), sphere(), { start: 0, end: 2 });
    assert.equal(constantAirborneFactor(history, -0.1, 1), undefined);
    assert.equal(constantAirborneFactor(history, 1, 2.1), undefined);
    assert.equal(constantAirborneFactor(history, 1, 1), undefined);
  });

  test("covers every second without a span", (): void => {
    const factor: IPreparedPhysicalInertiaFactor = sphere();
    const history = declareConstantAirborneFactor((): IAirborneOwnedInstant => instant(), factor, undefined);
    assert.equal(constantAirborneFactor(history, -1e9, 1e9), factor);
  });

  test("lends nothing to a sampled history or to one that copied another's factor", (): void => {
    assert.equal(constantAirborneFactor(instant, 0, 1), undefined);
    const fixed = declareConstantAirborneFactor((): IAirborneOwnedInstant => instant(), sphere(), undefined);
    const copy: IAirborneNativeHistory = Object.assign((): IAirborneOwnedInstant => instant(), fixed);
    assert.equal(copy.constant, fixed.constant);
    assert.equal(constantAirborneFactor(copy, 0, 1), undefined);
  });
});
