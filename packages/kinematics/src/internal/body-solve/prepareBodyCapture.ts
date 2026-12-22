import {
  AutoMovieGeometryBodySolveOperations as Solve,
  AutoMovieGeometryGravity as Gravity,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type { IAutoMovieVector3 as Vector } from "@automovie/interface";

import { BodyRow } from "./BodyRow";
import type { IBodyDemand } from "./IBodyDemand";
import type { IBodyDrift } from "./IBodyDrift";

/** Metres by which a solved capture point stays inside, for the curve between two solved instants. */
const INSET: number = 0.005;

/** The change at one instant, and the keys around it from which its rate is read. */
interface IStep {
  /** First variable of the instant, of the key before it and of the key after it. */
  readonly at: number;
  readonly before: number;
  readonly after: number;
  /** Seconds between those two keys, zero where the change stands alone. */
  readonly seconds: number;
}

/**
 * Prepare the rows that keep a body standing on both feet from having to step.
 *
 * It keeps its feet where its capture point stays over them: the mass centre,
 * carried on by its velocity for the time constant of the body as an inverted
 * pendulum (Pratt et al., Capture Point: A Step toward Humanoid Push Recovery,
 * Humanoids 2006).
 *
 * @param pose The pose of the instant, which the caller moves first.
 * @param drift The reference an instant later or earlier, which gives its rate.
 */
export function prepareBodyCapture(
  body: Solve.IArticulatedBody,
  pose: Solve.IArticulatedPose,
  { edges, floor }: NonNullable<IBodyDemand["support"]>,
  drift: IBodyDrift,
) {
  const { count } = body;
  const other: Solve.IArticulatedPose = body.open();
  other.refer(drift.root, drift.joints);
  const moved: Float64Array = new Float64Array(count);
  const rate: Float64Array = new Float64Array(count);
  /** Seconds that the velocity carries the mass centre, at the pose read last. */
  let ahead: number = 0;

  /** Metres that the capture point is beyond each edge. */
  function outside(change: Float64Array, from: number, rate: Float64Array): number[] {
    const centre: Vector = pose.centre();
    ahead = Math.sqrt(Math.max(0, centre.y - floor) / V.length(Gravity.down()));
    for (let i: number = 0; i < count; ++i) moved[i] = change[from + i]! + rate[i]! * drift.seconds;
    other.move(moved, 0);
    const point: Vector = V.addScaled(centre, V.subtract(other.centre(), centre), ahead / drift.seconds);
    return edges.map(({ normal, offset }) => V.dot(normal, point) - offset);
  }
  return {
    /** The share that the capture point takes of its way to the nearest edge. */
    share: (change: Float64Array, rate: Float64Array): number =>
      (Math.max(...outside(change, 0, rate)) + INSET) / INSET,
    /** The rows at a key, over its own block and those of the keys around it. */
    rows({ at, before, after, seconds }: IStep) {
      const sources: readonly number[] = [...new Set([before, at, after])];
      const width: number = sources.length * count;
      const values: Float64Array = new Float64Array(edges.length);
      const slopes: Float64Array = new Float64Array(edges.length * width);
      const here: Float64Array = new Float64Array(count);
      const beside: Float64Array = new Float64Array(count);
      return {
        group: { kinds: new Uint8Array(edges.length).fill(Solve.ConstrainedRow.atMost), values, slopes },
        blocks: sources.map((source) => source / count),
        read(point: Float64Array): void {
          for (let i: number = 0; i < count; ++i) rate[i] = seconds ? (point[after + i]! - point[before + i]!) / seconds : 0;
          for (const [e, value] of outside(point, at, rate).entries()) values[e] = BodyRow.metre * (value + INSET);
        },
        slope(): void {
          const centre: Vector = pose.centre();
          const velocity: Vector = V.scale(V.subtract(other.centre(), centre), 1 / drift.seconds);
          const part: number = ahead / drift.seconds;
          for (const [e, { normal }] of edges.entries()) {
            here.fill(0);
            beside.fill(0);
            // The time constant grows with the square root of the height.
            const lift: number = V.dot(normal, velocity) * ahead / (2 * (centre.y - floor));
            pose.centreSlope({ x: normal.x * (1 - part), y: normal.y * (1 - part) + lift, z: normal.z * (1 - part) },
              BodyRow.metre, here, 0);
            other.centreSlope(normal, BodyRow.metre, beside, 0);
            for (const [s, source] of sources.entries()) {
              const own: number = source === at ? 1 : 0;
              const rated: number = seconds ? ahead / seconds * ((source === after ? 1 : 0) - (source === before ? 1 : 0)) : 0;
              for (let i: number = 0; i < count; ++i)
                slopes[e * width + s * count + i] = own * (here[i]! + part * beside[i]!) + rated * beside[i]!;
            }
          }
        },
      };
    },
  };
}
