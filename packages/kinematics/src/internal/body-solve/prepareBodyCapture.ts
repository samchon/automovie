import {
  AutoMovieGeometryBodySolveOperations as Solve,
  AutoMovieGeometryFilmToleranceOperations as Film,
  AutoMovieGeometryGravity as Gravity,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type { IAutoMovieVector3 as Vector } from "@automovie/interface";

import type { IBodyCentre } from "./IBodyCentre";
import type { IBodyDemand } from "./IBodyDemand";
import type { IBodyDrift } from "./IBodyDrift";

/** Metres by which a planned capture point stays inside, for the curve between two instants. */
const INSET: number = Film.FILM_REFINEMENT;

/**
 * Prepare the capture point of a body that stands on both feet, which it must
 * not have to step for.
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
 * @param support What bears the body, with the edges that the contacts to come leave.
 */
export function prepareBodyCapture(
  bodies: readonly prepareBodyCapture.IBody[],
  { edges, floor, height }: Pick<IBodyDemand.ISupport, "edges" | "floor" | "height">,
) {
  const { seconds: away } = bodies[0]!.drift;
  const parts = bodies.map(({ actor, body, pose, drift, share }) => {
    const other: Solve.IArticulatedPose = body.open();
    other.refer(drift.root, drift.joints);
    return { actor, pose, other, share, moved: new Float64Array(body.count) };
  });
  const planes: readonly number[] = height > floor ? [floor, height] : [floor];
  /** Metres that the capture point is beyond each edge, plane after plane, with the seconds that carried it. */
  function read(): IBodyCentre.IEdge[] {
    let centre: Vector = { x: 0, y: 0, z: 0 }, later: Vector = centre;
    for (const { pose, other, share } of parts) {
      centre = V.addScaled(centre, pose.centre(), share);
      later = V.addScaled(later, other.centre(), share);
    }
    const speed: Vector = V.scale(V.subtract(later, centre), 1 / away);
    return planes.flatMap((plane) => {
      const seconds: number = Math.sqrt(Math.max(0, centre.y - plane) / V.length(Gravity.down()));
      const point: Vector = V.addScaled(centre, speed, seconds);
      return edges.map(({ normal, offset }) => ({ normal, seconds, beyond: V.dot(normal, point) - offset }));
    });
  }
  const outside = (): number => read().reduce((most, { beyond }) => Math.max(most, beyond), -Infinity);
  return {
    outside,
    /** The edges that a planned shift keeps, a little inside of those that are judged. */
    edges: (): IBodyCentre.IEdge[] => read().map((edge) => ({ ...edge, beyond: edge.beyond + INSET })),
    /** Show the references beside the instant changed, each actor by its own change and rate. */
    follow(changes: readonly Float64Array[], rates: readonly Float64Array[]): void {
      for (const { actor, other, moved } of parts) {
        const change: Float64Array = changes[actor]!, rate: Float64Array = rates[actor]!;
        for (let i: number = 0; i < moved.length; ++i) moved[i] = change[i]! + rate[i]! * away;
        other.move(moved, 0);
      }
    },
    /** The share of its way to the nearest edge that a capture point takes which is as many metres outside. */
    share: (metres: number): number => (metres + INSET) / INSET,
  };
}

/** Companion types of {@link prepareBodyCapture}. */
export namespace prepareBodyCapture {
  /** One body whose weight the feet bear. */
  export interface IBody {
    /** Whose change and rate move it. */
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
