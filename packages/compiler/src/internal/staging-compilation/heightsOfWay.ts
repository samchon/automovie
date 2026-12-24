import {
  AutoMovieGeometryPlanarIntersectionOperations,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieEnvironmentGroundGeometry,
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedStaging,
  IAutoMovieVector3,
} from "@automovie/interface";
import type { AutoMovieKinematicsPathLaying } from "@automovie/kinematics";
import { AutoMoviePhysicsClearancePreparing } from "@automovie/physics";

import type { IPasses } from "./IPasses";
import { stagingFinding } from "./stagingFinding";

type Course = AutoMovieKinematicsPathLaying.ICourse;

/**
 * Give a route that follows bodies in height the ground of these bodies, or answer `null` when there is
 * none.
 *
 * The ground under the begin counts, and where none is there the first one. A ground is stated in the
 * world, so only a route that is stated there can follow it. Any other one keeps its own rise, and that is
 * told.
 *
 * @param frame The frame that follows the route.
 * @param within The frame in which it is stated.
 * @param begin Where it begins.
 */
export function heightsOfWay(
  { passes, staging }: { readonly passes: Pick<IPasses, "tell">; readonly staging: IAutoMovieResolvedStaging },
  course: Course["course"],
  frame: IAutoMovieResolvedFrame,
  within: IAutoMovieResolvedFrame,
  begin: IAutoMovieVector3,
): Pick<Course, "course" | "heights"> {
  if (course.type !== "route" || course.onto === undefined)
    return { course, heights: null };
  const { onto, ...plain } = course;
  const grounds: readonly IAutoMovieEnvironmentGroundGeometry[] = staging.bodies
    .filter(({ id }) => onto.includes(id))
    .flatMap(({ rig }) => rig.rig.links)
    .flatMap(({ solids }) =>
      solids.flatMap((solid) => (solid.kind === "terrain" ? [solid.ground] : [])),
    );
  // Without any the laying of the way tells what is missing.
  const [first] = grounds;
  if (first === undefined) return { course, heights: null };
  if (!isWorld(within)) {
    passes.tell(
      stagingFinding({
        kind: "conflict",
        segments: ["course", "onto"],
        value: onto.join(", "),
        expected: "A route that is stated in the world",
        reason: "The heights of a ground are stated in the world, and this route is stated in another frame. It keeps the rise of its own pieces.",
        fix: "State the route in the world, or the rise of each piece.",
      }),
    );
    return { course: plain, heights: null };
  }
  const { x, z } = begin;
  const isIn = (ring: IAutoMovieEnvironmentGroundGeometry["boundary"]): boolean =>
    AutoMovieGeometryPlanarIntersectionOperations.pointInPlanarRing(
      { x, y: z },
      ring.map((point) => ({ x: point.x, y: point.z })),
    );
  const ground: IAutoMovieEnvironmentGroundGeometry = grounds.find(
    ({ boundary, holes }) => isIn(boundary) && !holes.some(isIn),
  ) ?? first;
  return { course, heights: { ground, span: spanOnGround(staging, frame) } };
}

function isWorld(frame: IAutoMovieResolvedFrame): boolean {
  if (frame.type !== "fixed" || frame.body !== -1) return false;
  const { position, rotation: { x, y, z } } = frame.transform;
  return [position.x, position.y, position.z, x, y, z].every((one) => one === 0);
}

/**
 * Metres of ground on which something stands: between the outermost ends that bear its link, or else as
 * wide as the solids of the link are. What has neither feels every form that the tolerance knows.
 */
function spanOnGround(
  { bodies, staging: { tolerance } }: IAutoMovieResolvedStaging,
  frame: IAutoMovieResolvedFrame,
): number {
  if (frame.type !== "fixed" || frame.body === -1) return tolerance.distance;
  const { rig } = bodies[frame.body]!;
  const feet: readonly IAutoMovieVector3[] = rig.carriers
    .filter(({ link }) => link === frame.link)
    .flatMap(({ ends }) => [...ends])
    .filter((end) => rig.ends[end]!.from === frame.link)
    .map((end) => ({ ...rig.rig.ends![end]!.rest.position, y: 0 }));
  const apart: number = Math.max(
    0,
    ...feet.flatMap((one, index) =>
      feet.slice(index + 1).map((other) => AutoMovieGeometryVector3.distance(one, other)),
    ),
  );
  if (apart > tolerance.distance) return apart;
  const { id } = rig.links[frame.link]!;
  const radius: number = AutoMoviePhysicsClearancePreparing.prepare({
    links: [
      {
        parent: -1,
        line: null,
        solids: rig.rig.links.find((one) => one.id === id)!.solids,
      },
    ],
  }).value.balls[3]!;
  return Math.max(tolerance.distance, 2 * radius);
}
