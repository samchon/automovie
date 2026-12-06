import {
  AutoMovieEngineMotionSecondary,
  AutoMovieEngineQuaternion,
} from "@automovie/engine";
import type {
  IAutoMovieSecondaryChain,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { vclose } from "../../../../tooling/test-runner/src/support/numeric/vclose";

/**
 * Verify the secondary chain's response to air velocity.
 *
 * Scenarios:
 * 1. At the carried tip, the wind samples lie on a ramp in world X. A rotated
 *    centre still gives the textbook world-X response, including gravity-only
 *    entry and release. An intra-knot ripple leaves the response unchanged.
 *    Shuffled reads include knots, intervals and both sides of the window.
 * 2. Still air gives the same tip as an omitted wind on an accelerating anchor.
 * 3. A joint with zero damping stays on a stationary carriage in moving air.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the wind, frame and boundary cases.
 * @evidence contracts/development/testing.md#behavioral-verification Prepares a single hanging joint through the engine entry.
 * @evidence contracts/development/testing.md#independent-expectations Solves the scalar critical ramp and homogeneous release independently.
 */
export function test_engine_motion_secondary_wind(): void {
  const root: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  const joint: IAutoMovieSecondaryChain.IJoint = {
    tip: { x: 0, y: -1, z: 0 },
    frequency: 1 / Math.PI,
    damping: 1,
    gravity: 2,
    radius: 0,
  };
  const frame: IAutoMovieTransform = {
    translation: { x: 2, y: 3, z: 4 },
    rotation: AutoMovieEngineQuaternion.identity(),
    scale: { x: 1, y: 1, z: 1 },
  };
  const centre: IAutoMovieTransform = {
    ...frame,
    rotation: AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(
      Math.PI / 2,
    ),
  };
  const props: IAutoMovieSecondaryChain.IProps = {
    root,
    joints: [joint],
    anchor: (): IAutoMovieTransform => frame,
    centre: (): IAutoMovieTransform => centre,
    start: 2,
    end: 3,
    step: 0.25,
  };
  function air(point: IAutoMovieVector3, t: number): IAutoMovieVector3 {
    const phase: number = (4 * (t - 2)) % 1;
    return { x: (point.x + point.y + t) / 6 + phase * (1 - phase), y: 0, z: 0 };
  }
  const driven: IAutoMovieSecondaryChain.IPrepared = prepare({
    ...props,
    wind: air,
  });

  // At (2, 2, 4), the knot wind is 1 + s/6, where s = t - 2. For
  // x'' + 4x' + 4x = 4(1 + s/6), the particular solution is (5 + s)/6.
  // The repeated pole -2 and the zero entry state give its free response.
  function ramp(s: number): number {
    return (5 + s - (5 + 11 * s) * Math.exp(-2 * s)) / 6;
  }
  const exit: number = ramp(1);
  const exitRate: number = 1 / 6 + (7 / 2) * Math.exp(-2);
  for (const t of [2.79, 2.125, 3, 2, 1.75, 3.5, 2.5, 6, 2.79]) {
    const s: number = t - props.start;
    const coast: number = t - props.end;
    const x: number =
      s <= 0
        ? 0
        : coast <= 0
          ? ramp(s)
          : (exit + (exitRate + 2 * exit) * coast) * Math.exp(-2 * coast);
    // Gravity holds y at -g/ω² = -0.5 m relative to the carried tip.
    const length: number = Math.hypot(x, 1.5);
    TestValidator.predicate(
      `wind-driven tip at ${t} s`,
      vclose(
        driven.sample(t).segments[0]!.tip,
        { x: 2 + x / length, y: 3 - 1.5 / length, z: 4 },
        1e-10,
      ),
    );
  }

  const moving: IAutoMovieSecondaryChain.IProps = {
    ...props,
    anchor: (t: number): IAutoMovieTransform => ({
      ...frame,
      translation: { ...frame.translation, x: 2 + (t - props.start) ** 3 },
    }),
  };
  const absent: IAutoMovieSecondaryChain.IPrepared = prepare(moving);
  const still: IAutoMovieSecondaryChain.IPrepared = prepare({
    ...moving,
    wind: (): IAutoMovieVector3 => root,
  });
  for (const t of [2.125, 2.75, 3, 3.5])
    TestValidator.predicate(
      `still air matches omitted wind at ${t} s`,
      vclose(
        still.sample(t).segments[0]!.tip,
        absent.sample(t).segments[0]!.tip,
        1e-10,
      ),
    );

  const undamped: IAutoMovieSecondaryChain.IPrepared = prepare({
    ...props,
    joints: [{ ...joint, damping: 0 }],
    wind: air,
  });
  TestValidator.predicate(
    "zero damping gives zero wind load",
    vclose(undamped.sample(2.75).segments[0]!.tip, { x: 2, y: 2, z: 4 }, 1e-10),
  );

  function prepare(
    input: IAutoMovieSecondaryChain.IProps,
  ): IAutoMovieSecondaryChain.IPrepared {
    const result: IAutoMovieSecondaryChain.ISuccess | IAutoMovieSecondaryChain.IFailure =
      AutoMovieEngineMotionSecondary.prepare(input);
    if (!result.success) throw new Error(result.reason);
    return result.value;
  }
}
