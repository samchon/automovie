import type { IAutoMovieSecondaryChain, IAutoMovieTransform } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { nclose } from "../../../../../../tooling/test-runner/src/support/numeric/nclose";
import type { IKnot } from "./IKnot";
import type { IKnotStep } from "./IKnotStep";
import { prepareAcceleration } from "./prepareAcceleration";
import { prepareDisplacement } from "./prepareDisplacement";
import { preparePlace } from "./preparePlace";

describe("prepareDisplacement", () => {
  const count: number = 8;
  const h: number = 0.25;
  const world = { translation: { x: 0, y: 0, z: 0 }, inverse: { x: 0, y: 0, z: 0, w: 1 } };
  const prepare = (
    anchor: (t: number) => IAutoMovieTransform,
    joint: IAutoMovieSecondaryChain.IJoint,
    wind?: IAutoMovieSecondaryChain.IProps["wind"],
  ) => {
    const knots: IKnot[] = Array.from({ length: count + 1 }, (_, k: number): IKnot => ({ time: k * h, anchor: anchor(k * h), centre: world }));
    const spans: IKnotStep[] = Array.from({ length: count }, (): IKnotStep => ({ duration: h, inverse: 1 / h }));
    return prepareDisplacement(joint, preparePlace(joint.tip), knots, spans, prepareAcceleration(count, h), wind);
  };
  const frame = (x: number): IAutoMovieTransform => ({
    translation: { x, y: 0, z: 0 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
    scale: { x: 1, y: 1, z: 1 },
  });
  const omega: number = 2 * Math.PI;

  test("hangs at g/ω² below a still carriage before, during and after the interval", () => {
    const displacement = prepare(() => frame(0), { tip: { x: 1, y: 0, z: 0 }, frequency: 1, damping: 0.5, gravity: 9.8, radius: 0 });
    for (const [index, t] of [[-1, 0], [3, 0.1], [count, 5]] as const) {
      const e = displacement(index, t);
      assert.ok(nclose(e.y, -9.8 / (omega * omega), 1e-14), `${index}`);
      assert.ok(nclose(e.x, 0, 1e-14), `${index}`);
    }
  });

  test("lags a uniformly accelerating carriage by the critically damped step a/ω²·((1 + ωt)e^−ωt − 1)", () => {
    const a: number = 2;
    const displacement = prepare((t: number) => frame(0.5 * a * t * t), { tip: { x: 0, y: -1, z: 0 }, frequency: 1, damping: 1, gravity: 0, radius: 0 });
    for (let k: number = 0; k < count; ++k) {
      const t: number = k * h + 0.1;
      const want: number = (a / (omega * omega)) * ((1 + omega * t) * Math.exp(-omega * t) - 1);
      assert.ok(nclose(displacement(k, 0.1).x, want, 1e-12), `${k}`);
    }
  });

  test("pushes a damped tip downwind by 2ζωu/ω² and lets it return after the interval", () => {
    const u: number = 0.3;
    const displacement = prepare(() => frame(0), { tip: { x: 0, y: -1, z: 0 }, frequency: 1, damping: 1, gravity: 0, radius: 0 }, () => ({ x: 0, y: 0, z: u }));
    const settled: number = (2 * omega * u) / (omega * omega);
    const t: number = 1.1;
    assert.ok(nclose(displacement(4, 0.1).z, settled * (1 - (1 + omega * t) * Math.exp(-omega * t)), 1e-12));
    assert.ok(Math.abs(displacement(count, 60).z) < 1e-12);
    const still = prepare(() => frame(0), { tip: { x: 0, y: -1, z: 0 }, frequency: 1, damping: 0, gravity: 0, radius: 0 }, () => ({ x: 0, y: 0, z: u }));
    assert.equal(still(4, 0.1).z, 0);
  });
});
