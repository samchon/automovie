import {
  AutoMovieGeometryBodySolveOperations as Solve,
  AutoMovieGeometryFilmToleranceOperations as Film,
  AutoMovieGeometryGravity as Gravity,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type { IAutoMovieVector3 as Vector } from "@automovie/interface";

import { BodyRow } from "./BodyRow";
import type { IBodyDemand } from "./IBodyDemand";
import type { IBodyDrift } from "./IBodyDrift";
import type { IBodySource } from "./IBodySource";

/** Metres by which a solved capture point stays inside, for the curve between two solved instants. */
const INSET: number = Film.FILM_REFINEMENT;

/**
 * Prepare the rows that keep a body standing on both feet from having to step.
 *
 * It keeps its feet where its capture point stays over them: the mass centre,
 * carried on by its velocity for the time constant of the body as an inverted
 * pendulum (Pratt et al., Capture Point: A Step toward Humanoid Push Recovery,
 * Humanoids 2006).
 *
 * @param actor Whose change and rate the rows read.
 * @param pose The pose of the instant, which the caller moves first.
 * @param drift The reference an instant later or earlier, which gives its rate.
 */
export function prepareBodyCapture(
  actor: number,
  body: Solve.IArticulatedBody,
  pose: Solve.IArticulatedPose,
  { edges, floor }: NonNullable<IBodyDemand["support"]>,
  drift: IBodyDrift,
) {
  const { count } = body;
  const width: number = 2 * count;
  const other: Solve.IArticulatedPose = body.open();
  other.refer(drift.root, drift.joints);
  const moved: Float64Array = new Float64Array(count);
  let opened: IBodySource.IRows | null = null;

  /** Seconds that a velocity carries the mass centre at a height. */
  const ahead = (centre: Vector): number =>
    Math.sqrt(Math.max(0, centre.y - floor) / V.length(Gravity.down()));
  /** Metres that the capture point is beyond each edge. */
  function outside(): number[] {
    const centre: Vector = pose.centre();
    const point: Vector = V.addScaled(centre, V.subtract(other.centre(), centre), ahead(centre) / drift.seconds);
    return edges.map(({ normal, offset }) => V.dot(normal, point) - offset);
  }
  const source: IBodySource = {
    columns: [{ type: "change", actor }, { type: "rate", actor }],
    open: () => opened ??= { kinds: new Uint8Array(edges.length).fill(Solve.ConstrainedRow.atMost),
      values: new Float64Array(edges.length), slopes: new Float64Array(edges.length * width) },
    name: () => "balance",
    unit: () => ({ amount: 1 / BodyRow.metre, unit: "m" }),
    read(): void {
      for (const [e, value] of outside().entries()) opened!.values[e] = BodyRow.metre * (value + INSET);
    },
    slope(): void {
      const { slopes } = opened!;
      slopes.fill(0);
      const centre: Vector = pose.centre();
      const velocity: Vector = V.scale(V.subtract(other.centre(), centre), 1 / drift.seconds);
      const seconds: number = ahead(centre);
      const part: number = seconds / drift.seconds;
      const beside: Float64Array = new Float64Array(count);
      for (const [e, { normal }] of edges.entries()) {
        // The time constant grows with the square root of the height.
        const lift: number = V.dot(normal, velocity) * seconds / (2 * (centre.y - floor));
        pose.centreSlope({ x: normal.x * (1 - part), y: normal.y * (1 - part) + lift, z: normal.z * (1 - part) },
          BodyRow.metre, slopes, e * width);
        beside.fill(0);
        other.centreSlope(normal, BodyRow.metre, beside, 0);
        // The pose beside the instant is the change and its rate over the time between.
        for (let i: number = 0; i < count; ++i) {
          slopes[e * width + i]! += part * beside[i]!;
          slopes[e * width + count + i] = seconds * beside[i]!;
        }
      }
    },
    bend(forces, matrix): void {
      const force: Vector = edges.reduce((sum, { normal }, e) => V.addScaled(sum, normal, forces[e]!), { x: 0, y: 0, z: 0 });
      const { seconds: away } = drift;
      const seconds: number = ahead(pose.centre());
      const beside: Float64Array = new Float64Array(count * count);
      other.centreBend(force, BodyRow.metre * seconds / away, beside, 0, count);
      pose.centreBend(force, BodyRow.metre * (1 - seconds / away), matrix, 0, width);
      for (let i: number = 0; i < count; ++i) for (let j: number = 0; j < count; ++j) {
        const value: number = beside[i * count + j]!;
        matrix[i * width + j]! += value;
        matrix[i * width + count + j]! += value * away;
        matrix[(count + i) * width + j]! += value * away;
        matrix[(count + i) * width + count + j]! += value * away * away;
      }
    },
  };
  return {
    source,
    move(change: Float64Array, rate: Float64Array): void {
      for (let i: number = 0; i < count; ++i) moved[i] = change[i]! + rate[i]! * drift.seconds;
      other.move(moved, 0);
    },
    /** The share that the capture point takes of its way to the nearest edge. */
    share: (): number => (outside().reduce((most, value) => Math.max(most, value), -Infinity) + INSET) / INSET,
  };
}
