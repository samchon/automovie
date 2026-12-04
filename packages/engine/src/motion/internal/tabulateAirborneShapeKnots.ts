import { AutoMovieEngineKinematics } from "../../kinematics/AutoMovieEngineKinematics";
import { AutoMovieEngineQuaternion } from "../../math/AutoMovieEngineQuaternion";

/*
 * Sample increasing knot seconds and their posed mass parts over a flight.
 * Parameter grid: Flight endpoints and an already validated uniform interval
 * count. The turn in radians is a shortest-arc bound on the sampled frames.
 * Infinity disables refinement.
 * Parameter maxKnots: Maximum count representable by the caller's packed table.
 * Parameter read: Pure pose evaluation at a second inside the span.
 * Returns: Fresh parallel arrays of knot seconds and poses. Every accepted pair
 * meets the turn bound when at least four uniform intervals were requested.
 * If the grid cannot advance in representable seconds or the table cannot
 * hold the required knots.
 */
export function tabulateAirborneShapeKnots(
  grid: IGrid,
  maxKnots: number,
  read: (
    t: number,
    uniformIndex?: number,
  ) => AutoMovieEngineKinematics.IPosedBody,
): tabulateAirborneShapeKnots.IKnots {
  const times: number[] = [grid.start];
  const knots: AutoMovieEngineKinematics.IPosedBody[] = [read(grid.start, 0)];
  const spacing: number = (grid.end - grid.start) / grid.intervals;
  const refine: boolean = grid.intervals >= 4;
  const pending: IKnot[] = [];
  for (let k: number = 1; k <= grid.intervals; ++k) {
    const end: number =
      k === grid.intervals ? grid.end : grid.start + k * spacing;
    if (end <= times[times.length - 1]! || end > grid.end)
      throw new Error(
        "A tabulated shape history needs distinct uniform knot times",
      );
    pending.push({ time: end, pose: read(end, k) });
    while (pending.length !== 0) {
      const right: IKnot = pending.pop()!;
      const left: number = times[times.length - 1]!;
      const angle: number = refine
        ? maximumTurn(knots[knots.length - 1]!, right.pose)
        : 0;
      if (angle <= grid.turn) {
        times.push(right.time);
        knots.push(right.pose);
        continue;
      }
      const available: number =
        maxKnots - knots.length - pending.length - (grid.intervals - k);
      const required: number = Math.max(2, Math.ceil(angle / grid.turn));
      if (available < 2 || required > available)
        throw new Error(
          "A tabulated shape history turn bound needs too many knots",
        );

      // A constant-speed turn needs exactly this many pieces. Divide that
      // minimum between the children, then measure each actual child turn.
      const ratio: number = Math.floor(required / 2) / required;
      const middle: number = left + (right.time - left) * ratio;
      if (middle <= left || middle >= right.time)
        throw new Error(
          `A tabulated shape history cannot resolve a ${angle} radian turn between ${left} and ${right.time} seconds (limit ${grid.turn})`,
        );
      pending.push(right, { time: middle, pose: read(middle) });
    }
  }
  return { times, knots };
}

/*
 * Uniform starting grid and the measured endpoint angle bound in radians.
 */
interface IGrid {
  readonly start: number;
  readonly end: number;
  readonly intervals: number;
  readonly turn: number;
}

export namespace tabulateAirborneShapeKnots {
  /*
   * Parallel owned arrays of increasing seconds and sampled poses.
   */
  export interface IKnots {
    times: number[];
    knots: AutoMovieEngineKinematics.IPosedBody[];
  }
}

/*
 * A posed shape at one representable second.
 */
interface IKnot {
  readonly time: number;
  readonly pose: AutoMovieEngineKinematics.IPosedBody;
}

/*
 * Greatest shortest-arc angle in radians among matching principal frames.
 */
function maximumTurn(
  a: AutoMovieEngineKinematics.IPosedBody,
  b: AutoMovieEngineKinematics.IPosedBody,
): number {
  let largest: number = 0;
  for (let i: number = 0; i < a.parts.length; ++i) {
    const angle: number = AutoMovieEngineQuaternion.angle(
      a.parts[i]!.inertiaRotation,
      b.parts[i]!.inertiaRotation,
    );
    largest = Math.max(largest, angle);
  }
  return largest;
}
