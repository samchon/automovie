import type { IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import type { IPreparedPhysicalInertiaFactor } from "../../physical-inertia/IPreparedPhysicalInertiaFactor";
import type { IAirborneOwnedInstant } from "../IAirborneOwnedInstant";
import { declareConstantAirborneFactor } from "./declareConstantAirborneFactor";

const instant = (): IAirborneOwnedInstant => ({
  inertia: { moments: { x: 2, y: 2, z: 2 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
  relative: { x: 0, y: 0, z: 0 },
});
const sphere = (): IPreparedPhysicalInertiaFactor => ({
  apply: (v: IAutoMovieVector3): IAutoMovieVector3 => ({ x: 2 * v.x, y: 2 * v.y, z: 2 * v.z }),
  solve: (v: IAutoMovieVector3): IAutoMovieVector3 => ({ x: v.x / 2, y: v.y / 2, z: v.z / 2 }),
});

describe("declareConstantAirborneFactor", (): void => {
  test("marks the reader itself native and binds the factor to it", (): void => {
    const evaluate = (): IAirborneOwnedInstant => instant();
    const factor: IPreparedPhysicalInertiaFactor = sphere();
    const history = declareConstantAirborneFactor(evaluate, factor, undefined);
    assert.equal(history.native, true);
    assert.equal(history.constant, factor);
    assert.equal(history.constant?.producer, history);
    assert.ok(Object.isFrozen(history.constant));
    assert.equal(history.span, undefined);
    // Checked last: the identity assertion narrows `history` to the bare reader.
    assert.equal(history, evaluate);
  });

  test("keeps a frozen copy of the covered span", (): void => {
    const span = { start: 1, end: 2 };
    const history = declareConstantAirborneFactor(instant, sphere(), span);
    span.end = 5;
    assert.deepEqual(history.span, { start: 1, end: 2 });
    assert.ok(Object.isFrozen(history.span));
  });

  test("declares no constant without a positive-definite factor", (): void => {
    const history = declareConstantAirborneFactor((): IAirborneOwnedInstant => instant(), null, undefined);
    assert.equal(history.native, true);
    assert.equal(history.constant, undefined);
  });
});
