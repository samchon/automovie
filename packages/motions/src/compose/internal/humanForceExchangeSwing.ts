import {
  AutoMovieEngineGravity,
  AutoMovieEngineMath,
  AutoMovieEngineMotionTrajectory,
} from "@automovie/engine";
import type { IAutoMovieIntegrateMotionTrajectory } from "@automovie/interface";

import type { IHumanForceExchangeSwingState } from "./IHumanForceExchangeSwingState";
import type { IHumanForceExchangeSwing } from "./IHumanForceExchangeSwing";
import type { IHumanForceExchangeSwingProps } from "./IHumanForceExchangeSwingProps";

/*
 * A throw's swing over the fulcrum, `I φ'' = M g r sin φ + τ` with `I = I_c
 * + M r²`, integrated once by fourth-order Runge-Kutta at the engine's
 * trajectory step in spans of the pendulum's time scale `sqrt(I / M g r)`,
 * released at the first second `φ` reaches `π / 2`, bisected to the step's
 * square; null when the rate falls to zero before the release after the
 * pull's drive has ended.
 */
export function humanForceExchangeSwing(props: IHumanForceExchangeSwingProps): IHumanForceExchangeSwing | null {
  const { mass, radius } = props;
  const gravity: number = props.gravity ?? AutoMovieEngineGravity.STANDARD;
  const moment: number = props.inertia + mass * radius * radius;
  const k: number = (mass * gravity * radius) / moment;
  const span: number = 1 / Math.sqrt(k);
  const until: number = props.until ?? 0;
  const drive: number = (props.torque ?? 0) / moment;
  function rate(
    t: number,
    x: readonly number[],
  ): IAutoMovieIntegrateMotionTrajectory.IRate {
    return {
      dx: [x[1]!, k * Math.sin(x[0]!) + (t < until ? drive : 0)],
    };
  }
  const spans: IAutoMovieIntegrateMotionTrajectory.ITrajectory[] = [];
  let start: readonly number[] = [props.angle, props.rate];
  let t0: number = 0;
  for (;;) {
    const trajectory: IAutoMovieIntegrateMotionTrajectory.ITrajectory =
      AutoMovieEngineMotionTrajectory.integrateMotionTrajectory({
        f: rate,
        x0: start,
        t0,
        t1: t0 + span,
        h: AutoMovieEngineMotionTrajectory.integrateMotionTrajectoryStep(),
      });
    spans.push(trajectory);
    const end: readonly number[] = trajectory.at(t0 + span).x;
    if (end[0]! >= Math.PI / 2) break;
    // While the pull still drives it, a body carried the other way by the
    // momentum it broke with is turned back; with the pull gone, a rate
    // fallen to none is a swing that has stopped.
    if (end[1]! <= 0 && t0 + span >= until) return null;
    start = end;
    t0 += span;
  }
  function at(seconds: number): readonly number[] {
    const index: number = Math.min(
      spans.length - 1,
      Math.max(0, Math.floor(seconds / span)),
    );
    return spans[index]!.at(seconds).x;
  }
  const last: IAutoMovieIntegrateMotionTrajectory.ITrajectory =
    spans[spans.length - 1]!;
  const release: number = AutoMovieEngineMath.bracketedBisection(
    (seconds: number): boolean => at(seconds)[0]! < Math.PI / 2,
    last.t0,
    last.t1,
    AutoMovieEngineMotionTrajectory.integrateMotionTrajectoryStep() ** 2,
  );
  return {
    release,
    sample: (seconds: number): IHumanForceExchangeSwingState => {
      const read: readonly number[] = at(Math.min(release, seconds));
      return { angle: read[0]!, rate: read[1]! };
    },
  };
}
