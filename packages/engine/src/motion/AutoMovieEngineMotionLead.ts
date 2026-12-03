import type {
  IAutoMovieMotionLead,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineKeyframeSearch } from "../math/AutoMovieEngineKeyframeSearch";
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
    const start: number = props.start;
    const end: number = props.end;
    const count: number = Math.max(1, Math.ceil((end - start) / step));
    const times: number[] = [];
    const points: IAutoMovieVector3[] = [];
    const lengths: number[] = [];
    for (let i: number = 0; i <= count; i++) {
      const t: number =
        i === count ? end : start + (i * (end - start)) / count;
      const point: IAutoMovieVector3 = props.path(t);
      times.push(t);
      lengths.push(
        i === 0
          ? 0
          : lengths[i - 1]! +
              AutoMovieEngineVector3.distance(points[i - 1]!, point),
      );
      points.push(point);
    }
    const about: (angleDeg: number) => IAutoMovieQuaternion =
      AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 });
    const waiting: IAutoMovieQuaternion = heading(
      firstDirection(points),
      about,
    );
    const headings: readonly IAutoMovieQuaternion[] = points
      .slice(1)
      .map(
        (to: IAutoMovieVector3, i: number): IAutoMovieQuaternion =>
          heading(AutoMovieEngineVector3.subtract(to, points[i]!), about),
      );
    // Each path segment's line, prepared on its two points.
    const along: readonly ((ratio: number) => IAutoMovieVector3)[] = points
      .slice(1)
      .map(
        (to: IAutoMovieVector3, i: number): ((ratio: number) => IAutoMovieVector3) =>
          AutoMovieEngineVector3.prepareLerp(points[i]!, to),
      );
    const walkedAt: (t: number) => number = prepareInterpolation(
      times,
      lengths,
    );
    const segmentAt: (length: number) => number = prepareSegment(lengths);
    const distance: number = props.distance;
    return {
      root: (t: number): IAutoMovieRigidTransform => {
        const wanted: number =
          walkedAt(Math.min(end, Math.max(start, t))) - distance;
        if (wanted <= 0) return { position: points[0]!, rotation: { ...waiting } };
        const k: number = segmentAt(wanted);
        const span: number = lengths[k + 1]! - lengths[k]!;
        const u: number = span === 0 ? 0 : (wanted - lengths[k]!) / span;
        return {
          position: along[k]!(u),
          rotation: { ...headings[k]! },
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
function heading(
  direction: IAutoMovieVector3,
  about: (angleDeg: number) => IAutoMovieQuaternion,
): IAutoMovieQuaternion {
  if (direction.x === 0 && direction.z === 0) return { x: 0, y: 0, z: 0, w: 1 };
  return about((Math.atan2(direction.x, direction.z) * 180) / Math.PI);
}

/*
 * The index of the knot interval holding a value of a non-decreasing table,
 * by bisection; the last interval for the table's end.
 */
function prepareSegment(table: readonly number[]): (value: number) => number {
  return AutoMovieEngineKeyframeSearch.prepareSegment(
    table.length,
    (index: number): number => table[index]!,
    "next",
  );
}

/*
 * Piecewise-linear interpolation of a table over strictly increasing knots.
 */
function prepareInterpolation(
  xs: readonly number[],
  ys: readonly number[],
): (x: number) => number {
  const segmentAt: (x: number) => number = prepareSegment(xs);
  return (x: number): number => {
    const k: number = segmentAt(x);
    const span: number = xs[k + 1]! - xs[k]!;
    return span === 0
      ? ys[k]!
      : ys[k]! + ((ys[k + 1]! - ys[k]!) * (x - xs[k]!)) / span;
  };
}
