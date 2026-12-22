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
 * Humanoids 2006). A body that bears others balances the centre of them all.
 *
 * Feet at two heights leave open where the pendulum turns. Its length moves the
 * capture point along one segment, so the lowest and the highest bearing point
 * bound it.
 *
 * @param bodies The standing body, then those that it bears. All drifts are taken
 *   as many seconds from the instant.
 */
export function prepareBodyCapture(
  bodies: readonly prepareBodyCapture.IBody[],
  { edges, floor, height }: NonNullable<IBodyDemand["support"]>,
) {
  const { seconds: away } = bodies[0]!.drift;
  let width: number = 0;
  const parts = bodies.map(({ actor, body, pose, drift, share }) => {
    const { count } = body;
    const other: Solve.IArticulatedPose = body.open();
    other.refer(drift.root, drift.joints);
    const at: number = width;
    width += 2 * count;
    return { actor, count, pose, other, share, at, moved: new Float64Array(count), beside: new Float64Array(count) };
  });
  const planes: readonly number[] = height > floor ? [floor, height] : [floor];
  let opened: IBodySource.IRows | null = null;

  const centre = (): Vector => parts.reduce((sum, { pose, share }) => V.addScaled(sum, pose.centre(), share), { x: 0, y: 0, z: 0 });
  /** Metres a second of the common mass centre. */
  function velocity(): Vector {
    const later: Vector = parts.reduce((sum, { other, share }) => V.addScaled(sum, other.centre(), share), { x: 0, y: 0, z: 0 });
    return V.scale(V.subtract(later, centre()), 1 / away);
  }
  /** Seconds that a velocity carries the mass centre at a height over a plane. */
  const ahead = ({ y }: Vector, plane: number): number => Math.sqrt(Math.max(0, y - plane) / V.length(Gravity.down()));
  /** Metres that the capture point is beyond each edge, plane after plane. */
  function outside(): number[] {
    const from: Vector = centre(), speed: Vector = velocity();
    return planes.flatMap((plane) => {
      const point: Vector = V.addScaled(from, speed, ahead(from, plane));
      return edges.map(({ normal, offset }) => V.dot(normal, point) - offset);
    });
  }
  const rows: number = planes.length * edges.length;
  const source: IBodySource = {
    columns: parts.flatMap(({ actor }): IBodySource.IColumn[] => [{ type: "change", actor }, { type: "rate", actor }]),
    open: () => opened ??= { kinds: new Uint8Array(rows).fill(Solve.ConstrainedRow.atMost),
      values: new Float64Array(rows), slopes: new Float64Array(rows * width) },
    name: () => "balance",
    unit: () => ({ amount: 1 / BodyRow.metre, unit: "m" }),
    read(): void {
      for (const [e, value] of outside().entries()) opened!.values[e] = BodyRow.metre * (value + INSET);
    },
    slope(): void {
      const { slopes } = opened!;
      slopes.fill(0);
      const from: Vector = centre(), speed: Vector = velocity();
      for (const [p, plane] of planes.entries()) {
        const seconds: number = ahead(from, plane);
        const part: number = seconds / away;
        for (const [e, { normal }] of edges.entries()) {
          const row: number = (p * edges.length + e) * width;
          // The time constant grows with the square root of the height.
          const lift: number = V.dot(normal, speed) * seconds / (2 * (from.y - plane));
          for (const { count, pose, other, share, at, beside } of parts) {
            pose.centreSlope({ x: normal.x * (1 - part), y: normal.y * (1 - part) + lift, z: normal.z * (1 - part) },
              BodyRow.metre * share, slopes, row + at);
            beside.fill(0);
            other.centreSlope(normal, BodyRow.metre * share, beside, 0);
            // The pose beside the instant is the change and its rate over the time between.
            for (let i: number = 0; i < count; ++i) {
              slopes[row + at + i]! += part * beside[i]!;
              slopes[row + at + count + i] = seconds * beside[i]!;
            }
          }
        }
      }
    },
    bend(forces, matrix): void {
      const from: Vector = centre();
      // Every plane pulls along the edges, each for its own time.
      let here: Vector = { x: 0, y: 0, z: 0 }, there: Vector = here;
      for (const [p, plane] of planes.entries()) {
        const force: Vector = edges.reduce((sum, { normal }, e) =>
          V.addScaled(sum, normal, forces[p * edges.length + e]!), { x: 0, y: 0, z: 0 });
        const part: number = ahead(from, plane) / away;
        here = V.addScaled(here, force, 1 - part);
        there = V.addScaled(there, force, part);
      }
      for (const { count, pose, other, share, at } of parts) {
        const corner: number = at * (width + 1);
        const beside: Float64Array = new Float64Array(count * count);
        other.centreBend(there, BodyRow.metre * share, beside, 0, count);
        pose.centreBend(here, BodyRow.metre * share, matrix, corner, width);
        for (let i: number = 0; i < count; ++i) for (let j: number = 0; j < count; ++j) {
          const value: number = beside[i * count + j]!;
          matrix[corner + i * width + j]! += value;
          matrix[corner + i * width + count + j]! += value * away;
          matrix[corner + (count + i) * width + j]! += value * away;
          matrix[corner + (count + i) * width + count + j]! += value * away * away;
        }
      }
    },
  };
  return {
    source,
    /** Show the references beside the instant changed, each actor by its own change and rate. */
    move(changes: readonly Float64Array[], rates: readonly Float64Array[]): void {
      for (const { actor, count, other, moved } of parts) {
        const change: Float64Array = changes[actor]!, rate: Float64Array = rates[actor]!;
        for (let i: number = 0; i < count; ++i) moved[i] = change[i]! + rate[i]! * away;
        other.move(moved, 0);
      }
    },
    /** The share that the capture point takes of its way to the nearest edge. */
    share: (): number => (outside().reduce((most, value) => Math.max(most, value), -Infinity) + INSET) / INSET,
  };
}

/** Companion types of {@link prepareBodyCapture}. */
export namespace prepareBodyCapture {
  /** One body whose weight the feet bear. */
  export interface IBody {
    /** Whose change and rate the rows read. */
    readonly actor: number;
    readonly body: Solve.IArticulatedBody;
    /** The pose of the instant, which the caller moves first. */
    readonly pose: Solve.IArticulatedPose;
    /** The reference an instant later or earlier, which gives its rate. */
    readonly drift: IBodyDrift;
    /** The part of the whole weight that is its own. */
    readonly share: number;
  }
}
