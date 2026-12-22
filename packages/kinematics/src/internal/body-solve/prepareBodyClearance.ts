import {
  AutoMovieGeometryBodySolveOperations as Solve,
  AutoMovieGeometryFilmToleranceOperations as Film,
  AutoMovieGeometrySeparationOperations as Separation,
} from "@automovie/geometry";
import type { IAutoMovieModelProducts, IAutoMovieRigidTransform as Frame } from "@automovie/interface";

import type { IBodyClearance } from "./IBodyClearance";
import { prepareSeparationRows } from "./prepareSeparationRows";

/**
 * Prepare the rows that keep the parts of one body out of each other and out of
 * the ground.
 *
 * Flesh gives way by what film shows. Only parts that the solve can move against
 * each other make a pair, so the fingers of one hand do not.
 */
export function prepareBodyClearance(body: Solve.IArticulatedBody, props: {
  readonly segments: IAutoMovieModelProducts.IHumanSegments;
  readonly parents: ReadonlyMap<string, string | null>;
}) {
  const { segments, collisionExclusions, joints } = props.segments;
  const names: ReadonlySet<string> = new Set(body.bones);
  const moving: ReadonlySet<string | null> = new Set(body.variables.map(({ bone }) => bone));
  const carrier = (bone: string): string | null => {
    let at: string | null = bone;
    while (at !== null && !moving.has(at)) at = props.parents.get(at) ?? null;
    return at;
  };
  const shape: Separation.ISeparationBody =
    { bones: body.bones, segments: segments.filter(({ bone }) => names.has(bone)), joints, collisionExclusions };
  const own: Separation.ISeparationSet = Separation.prepareSeparationSet({
    bodies: [shape],
    gap: (first, second) => carrier(first.bone) === carrier(second.bone) ? null : Film.FILM_REFINEMENT - Film.FILM_SELF,
  });
  const over: Separation.ISeparationSet = Separation.prepareSeparationSet({
    bodies: [shape, { bones: ["ground"], segments: [{ bone: "ground", shapes: [{ kind: "half-space",
      transform: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } }] }] }],
    gap: (first, second) => first.body === second.body ? null : Film.FILM_REFINEMENT - Film.FILM_SLIP,
  });
  const { count } = body;
  return {
    /** The body as one of several whose parts may meet. */
    shape,
    /** Watch one instant of an actor through its pose, as it was moved last. */
    self: (actor: number, pose: Solve.IArticulatedPose): IBodyClearance => prepareSeparationRows({
      set: own, bodies: [{ actor, count, pose }], placements: [pose.world], limit: Film.FILM_SELF }),
    /**
     * Watch the parts over the ground at one instant.
     *
     * @param frame The surface of the ground, its normal along +Y.
     * @param placed The bones whose place on it something else gives.
     */
    ground(actor: number, pose: Solve.IArticulatedPose, { position: p, rotation: q }: Frame, placed: ReadonlySet<string>): IBodyClearance {
      return prepareSeparationRows({ set: over, bodies: [{ actor, count, pose }, null], limit: Film.FILM_SLIP,
        placements: [pose.world, Float64Array.of(p.x, p.y, p.z, q.x, q.y, q.z, q.w)],
        excludes: ({ first }) => placed.has(first.bone) });
    },
  };
}
