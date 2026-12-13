import type {
  IAutoMovieIntegrateMotionTrajectory,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineMath } from "../../../math/AutoMovieEngineMath";
import { AutoMovieEngineQuaternion } from "../../../math/AutoMovieEngineQuaternion";
import { powBinary64 } from "../../binary64/binary64Operations";
import { readMotionTrajectoryRotationVectorRate } from "../rotation/readMotionTrajectoryRotationVectorRate";
import { scaleMotionTrajectoryRotationVector } from "../rotation/scaleMotionTrajectoryRotationVector";
import { turnMotionTrajectoryQuaternion } from "../rotation/turnMotionTrajectoryQuaternion";
import type { IMotionTrajectoryFixed } from "../sampling/IMotionTrajectoryFixed";
import { prepareFixedMotionTrajectoryRead } from "../sampling/prepareFixedMotionTrajectoryRead";

/**
 * Integrate an admitted interval on the fixed grid of step `h`.
 *
 * Runge–Kutta–Munthe-Kaas carries the vector and the optional orientation. A
 * vector-only trajectory stops at the first dense event root. The caller owns
 * the admission of the interval, step, state and rate.
 */
export function integrateFixedMotionTrajectory(
  props: IAutoMovieIntegrateMotionTrajectory.IProps,
  rate: IAutoMovieIntegrateMotionTrajectory.IProps["f"],
  h: number,
): IMotionTrajectoryFixed {
  const { start, end: requestedEnd } = props;
  const n: number = props.x0.length;
  const oriented: boolean = props.q0 !== undefined;
  function add(x: number[], k: readonly number[], s: number): number[] {
    return x.length === 0
      ? x
      : x.map((v: number, i: number): number => v + s * k[i]!);
  }

  // Only retained knot derivatives need an owned snapshot. Copy numeric
  // indices rather than iterating an externally supplied derivative array.
  const retained: IAutoMovieIntegrateMotionTrajectory.IProps["f"] = (
    t: number,
    x: readonly number[],
    q: IAutoMovieQuaternion | null,
  ): IAutoMovieIntegrateMotionTrajectory.IRate => {
    const r: IAutoMovieIntegrateMotionTrajectory.IRate = rate(t, x, q);
    let dx: readonly number[] = x;
    if (n !== 0) {
      const values: number[] = [];
      for (let i: number = 0; i < n; i++) values.push(r.dx[i]!);
      dx = values;
    }
    const w: IAutoMovieVector3 | undefined = oriented ? r.w : undefined;
    return {
      dx,
      w: w === undefined ? undefined : { x: w.x, y: w.y, z: w.z },
    };
  };

  const steps: number = Math.ceil((requestedEnd - start) / h);

  // A step so fine that the count passes 2^53 (Infinity for a subnormal
  // step over a whole second) leaves a grid no index counts exactly.
  if (steps > Number.MAX_SAFE_INTEGER)
    throw new Error(
      `integrateMotionTrajectory: the step ${h} makes a count of ${steps} steps over the interval, which is not a safe-integer count`,
    );
  const times: number[] = [start];
  const xs: number[][] = [[...props.x0]];
  const qs: (IAutoMovieQuaternion | null)[] = [
    oriented ? AutoMovieEngineQuaternion.normalize(props.q0!) : null,
  ];
  const ks: IAutoMovieIntegrateMotionTrajectory.IRate[] = [
    retained(start, xs[0]!, qs[0]!),
  ];
  // Events end the trajectory where they cross (vector states only).
  const events: readonly IAutoMovieIntegrateMotionTrajectory.IEvent[] =
    oriented ? [] : (props.events ?? []);
  let signs: number[] = events.map(
    (e: IAutoMovieIntegrateMotionTrajectory.IEvent): number =>
      e.g(start, xs[0]!),
  );
  let end: number = requestedEnd;
  let stopped: number | undefined;
  for (let s: number = 0; s < steps; s++) {
    const t: number = times[s]!;
    const next: number =
      s === steps - 1 ? requestedEnd : start + (s + 1) * h;
    const dt: number = next - t;
    const x: number[] = xs[s]!;
    const q: IAutoMovieQuaternion | null = qs[s]!;

    // Runge-Kutta-Munthe-Kaas: each stage's orientation is the step's start
    // turned by a rotation vector, and the stage's body rate is carried back
    // to that vector's derivative by the inverse differential of the
    // exponential, so the orientation keeps the method's fourth order.
    const k1: IAutoMovieIntegrateMotionTrajectory.IRate = ks[s]!;
    const u1: IAutoMovieVector3 | undefined = k1.w;
    const v2: IAutoMovieVector3 | undefined = oriented
      ? scaleMotionTrajectoryRotationVector(u1, dt / 2)
      : undefined;
    const k2: IAutoMovieIntegrateMotionTrajectory.IRate = rate(
      t + dt / 2,
      add(x, k1.dx, dt / 2),
      oriented ? turnMotionTrajectoryQuaternion(q, v2) : null,
    );
    const u2: IAutoMovieVector3 | undefined = oriented
      ? readMotionTrajectoryRotationVectorRate(v2, k2.w)
      : undefined;
    const v3: IAutoMovieVector3 | undefined = oriented
      ? scaleMotionTrajectoryRotationVector(u2, dt / 2)
      : undefined;
    const k3: IAutoMovieIntegrateMotionTrajectory.IRate = rate(
      t + dt / 2,
      add(x, k2.dx, dt / 2),
      oriented ? turnMotionTrajectoryQuaternion(q, v3) : null,
    );
    const u3: IAutoMovieVector3 | undefined = oriented
      ? readMotionTrajectoryRotationVectorRate(v3, k3.w)
      : undefined;
    const v4: IAutoMovieVector3 | undefined = oriented
      ? scaleMotionTrajectoryRotationVector(u3, dt)
      : undefined;
    const k4: IAutoMovieIntegrateMotionTrajectory.IRate = rate(
      t + dt,
      add(x, k3.dx, dt),
      oriented ? turnMotionTrajectoryQuaternion(q, v4) : null,
    );
    const u4: IAutoMovieVector3 | undefined = oriented
      ? readMotionTrajectoryRotationVectorRate(v4, k4.w)
      : undefined;
    const xn: number[] =
      n === 0
        ? x
        : x.map(
            (v: number, i: number): number =>
              v +
              (dt / 6) *
                (k1.dx[i]! + 2 * k2.dx[i]! + 2 * k3.dx[i]! + k4.dx[i]!),
          );
    const step: IAutoMovieVector3 | undefined =
      q === null
        ? undefined
        : {
            x: (dt / 6) * (u1!.x + 2 * u2!.x + 2 * u3!.x + u4!.x),
            y: (dt / 6) * (u1!.y + 2 * u2!.y + 2 * u3!.y + u4!.y),
            z: (dt / 6) * (u1!.z + 2 * u2!.z + 2 * u3!.z + u4!.z),
          };
    const qn: IAutoMovieQuaternion | null =
      q === null
        ? null
        : AutoMovieEngineQuaternion.normalize(
            turnMotionTrajectoryQuaternion(q, step)!,
          );
    const kn: IAutoMovieIntegrateMotionTrajectory.IRate = retained(
      next,
      xn,
      qn,
    );

    // The first event that crosses in its direction within this step ends
    // the trajectory at its root on the step's cubic Hermite, the knots'
    // own dense output (SciPy `solve_ivp` `solve_event_equation`; Hairer,
    // Nørsett and Wanner II.6).
    if (events.length !== 0) {
      const hermite = (at: number): number[] => {
        const u: number = (at - t) / dt;
        const u2: number = u * u;
        const u3: number = u2 * u;
        return x.map(
          (v: number, i: number): number =>
            (2 * u3 - 3 * u2 + 1) * v +
            (u3 - 2 * u2 + u) * dt * k1.dx[i]! +
            (-2 * u3 + 3 * u2) * xn[i]! +
            (u3 - u2) * dt * kn.dx[i]!,
        );
      };
      const after: number[] = events.map(
        (e: IAutoMovieIntegrateMotionTrajectory.IEvent): number =>
          e.g(next, xn),
      );
      let first: number = Infinity;
      for (const [k, e] of events.entries()) {
        const before: number = signs[k]!;
        const now: number = after[k]!;
        const rising: boolean = before < 0 && now >= 0;
        const falling: boolean = before > 0 && now <= 0;
        const counted: boolean =
          e.direction === "rising"
            ? rising
            : e.direction === "falling"
              ? falling
              : rising || falling;
        if (!counted) continue;
        const root: number =
          now === 0
            ? next
            : AutoMovieEngineMath.bracketedRoot(
                (at: number): number => e.g(at, hermite(at)),
                t,
                next,
                dt * powBinary64(2, -40),
              );
        if (root < first) {
          first = root;
          stopped = k;
        }
      }
      signs = after;
      if (stopped !== undefined) {
        end = first;
        const xe: number[] = first === next ? xn : hermite(first);
        times.push(first);
        xs.push(xe);
        qs.push(null);
        ks.push(first === next ? kn : retained(first, xe, null));
        break;
      }
    }
    times.push(next);
    xs.push(xn);
    qs.push(qn);
    ks.push(kn);
  }

  const trajectory: IMotionTrajectoryFixed =
    prepareFixedMotionTrajectoryRead({
      start,
      end,
      h,
      times,
      xs,
      qs,
      ks,
      oriented,
    });
  return stopped === undefined ? trajectory : { ...trajectory, stopped };
}
