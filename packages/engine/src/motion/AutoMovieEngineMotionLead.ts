import type {
  IAutoMovieMotionLead,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineQuaternion } from "../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineVector3 } from "../math/AutoMovieEngineVector3";
import { AutoMovieEngineMotionTrajectory } from "./AutoMovieEngineMotionTrajectory";

/**
 * Leads: an entity's root kept on its holder's path, for a horse led by its
 * rope, a dog on a leash or a cart pushed by its handles.
 */
export namespace AutoMovieEngineMotionLead {
  /**
   * Prepare the station kept behind a holder along the holder's own path.
   *
   * The holder's path is read once, at the engine's plan step from `from` to
   * `to`, and its arc length accumulated by the chord between consecutive knots
   * (exact for a path straight between knots, converging as the square of the
   * step otherwise). At a film second the led root lies where the path had
   * covered `distance` metres fewer than the holder has, found by bisection on
   * the monotone length table and linear interpolation between its knots; its
   * heading faces along the path there, about +Y, so the led body follows the
   * turns its holder walked. Before the holder has walked `distance`, the root
   * waits at the path's start, facing the first direction walked. Every read is
   * a pure function of the second.
   *
   * @param props The holder's path, the distance and the window.
   * @returns The led root reader.
   */
  export function prepare(
    props: IAutoMovieMotionLead.IStation,
  ): IAutoMovieMotionLead.IStationed {
    const step: number =
      AutoMovieEngineMotionTrajectory.integrateMotionTrajectoryStep();
    const count: number = Math.max(
      1,
      Math.ceil((props.to - props.from) / step),
    );
    const times: number[] = [];
    const points: IAutoMovieVector3[] = [];
    const lengths: number[] = [];
    for (let i: number = 0; i <= count; i++) {
      const seconds: number =
        i === count
          ? props.to
          : props.from + (i * (props.to - props.from)) / count;
      const point: IAutoMovieVector3 = props.path(seconds);
      times.push(seconds);
      lengths.push(
        i === 0
          ? 0
          : lengths[i - 1]! +
              AutoMovieEngineVector3.distance(points[i - 1]!, point),
      );
      points.push(point);
    }
    const first: IAutoMovieVector3 = firstDirection(points);
    return {
      root: (seconds: number): IAutoMovieRigidTransform => {
        const t: number = Math.min(props.to, Math.max(props.from, seconds));
        const walked: number = interpolate(times, lengths, t);
        const wanted: number = walked - props.distance;
        if (wanted <= 0)
          return { position: points[0]!, rotation: heading(first) };
        const index: number = segment(lengths, wanted);
        const span: number = lengths[index + 1]! - lengths[index]!;
        const share: number =
          span === 0 ? 0 : (wanted - lengths[index]!) / span;
        const from: IAutoMovieVector3 = points[index]!;
        const to: IAutoMovieVector3 = points[index + 1]!;
        return {
          position: AutoMovieEngineVector3.lerp(from, to, share),
          rotation: heading(AutoMovieEngineVector3.subtract(to, from)),
        };
      },
    };
  }
}

/*
 * The first nonzero horizontal direction the path walks, +Z when it never
 * moves.
 */
function firstDirection(
  points: readonly IAutoMovieVector3[],
): IAutoMovieVector3 {
  for (let i: number = 1; i < points.length; i++) {
    const d: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      points[i]!,
      points[i - 1]!,
    );
    if (d.x !== 0 || d.z !== 0) return d;
  }
  return { x: 0, y: 0, z: 1 };
}

/*
 * The heading facing a horizontal direction: a turn about +Y taking +Z onto
 * it; identity for a vertical or zero direction.
 */
function heading(direction: IAutoMovieVector3): IAutoMovieQuaternion {
  if (direction.x === 0 && direction.z === 0) return { x: 0, y: 0, z: 0, w: 1 };
  return AutoMovieEngineQuaternion.fromAxisAngle(
    { x: 0, y: 1, z: 0 },
    (Math.atan2(direction.x, direction.z) * 180) / Math.PI,
  );
}

/*
 * The index of the knot interval holding a value of a non-decreasing table,
 * by bisection; the last interval for the table's end.
 */
function segment(table: readonly number[], value: number): number {
  let low: number = 0;
  let high: number = table.length - 1;
  while (high - low > 1) {
    const middle: number = (low + high) >> 1;
    if (table[middle]! <= value) low = middle;
    else high = middle;
  }
  return low;
}

/*
 * Piecewise-linear interpolation of a table over strictly increasing knots.
 */
function interpolate(
  xs: readonly number[],
  ys: readonly number[],
  x: number,
): number {
  const i: number = segment(xs, x);
  const span: number = xs[i + 1]! - xs[i]!;
  return span === 0
    ? ys[i]!
    : ys[i]! + ((ys[i + 1]! - ys[i]!) * (x - xs[i]!)) / span;
}
