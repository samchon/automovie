import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  IAutoMovieEnvironmentGroundGeometry,
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedStaging,
  IAutoMovieResolvedStatement,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieKinematicsPathLaying } from "../../services/AutoMovieKinematicsPathLaying";
import { stagingFinding } from "../finding-placing/stagingFinding";
import type { IPasses } from "../leg-solving/IPasses";
import { deckUnderWay } from "./deckUnderWay";
import { rigidFrameLink } from "./rigidFrameLink";

/**
 * Give a route that follows bodies in height the grounds of these bodies, or answer `null` when there are
 * none.
 *
 * A ground is stated in the world, so only a route that is stated there can follow it. Any other one keeps
 * its own rise, and that is told.
 *
 * The deck of a hanging bridge takes its shape from what moves over it. One cord between two holds is only
 * stated here (`deckUnderWay`). The recorded laying of the way settles it, so an edit elsewhere repeats no
 * rest. No height is taken from any other loose body, and that is told with its cause.
 *
 * @param route The statement of the way.
 */
export function heightsOfWay(
  { passes, staging }: {
    readonly passes: Pick<IPasses, "tell" | "prepareClearance" | "sweepTree" | "placeFrames" | "startsOf">;
    readonly staging: IAutoMovieResolvedStaging;
  },
  course: Course["course"],
  route: IAutoMovieResolvedStatement,
): Pick<Course, "course" | "heights"> {
  if (course.type !== "route" || course.onto === undefined)
    return { course, heights: null };
  const [frame, within] = route.frames as readonly [IAutoMovieResolvedFrame, IAutoMovieResolvedFrame];
  const { onto, ...plain } = course;
  /** The followed bodies that have heights, with the grounds that they state. */
  const followed: { readonly body: number; readonly stated: readonly IAutoMovieEnvironmentGroundGeometry[] }[] = [];
  const bare: string[] = [];
  for (const [body, { id, rig: { rig } }] of staging.bodies.entries()) {
    if (!onto.includes(id)) continue;
    const stated: readonly IAutoMovieEnvironmentGroundGeometry[] = rig.links.flatMap(({ solids }) =>
      solids.flatMap((solid) => (solid.kind === "terrain" ? [solid.ground] : [])),
    );
    if (stated.length > 0 || rig.loose?.some(({ type }) => type !== "joints")) followed.push({ body, stated });
    else bare.push(id);
  }
  // The laying of the way tells what is missing when no body has a height.
  if (followed.length === 0) return { course, heights: null };
  if (bare.length > 0)
    passes.tell(
      stagingFinding({
        kind: "missing",
        segments: ["course", "onto"],
        value: bare.join(", "),
        expected: "The heights of the bodies that the way follows",
        reason: `The rig of ${bare.join(", ")} states no ground. The way follows the other bodies alone.`,
        fix: "Give the body a ground, or leave it out.",
      }),
    );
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
  const bodies: readonly number[] = staging.bodies.flatMap(({ id }, body) => (onto.includes(id) ? [body] : []));
  const grounds: readonly IAutoMovieEnvironmentGroundGeometry[] = followed.flatMap(({ stated }) => stated);
  const decks: readonly AutoMovieKinematicsPathLaying.IDeck[] = followed.flatMap(({ body, stated }) => {
    if (stated.length > 0) return [];
    const deck: AutoMovieKinematicsPathLaying.IDeck | string = deckUnderWay({
      passes,
      staging,
      route,
      body,
      onto: bodies,
    });
    if (typeof deck !== "string") return [deck];
    const { id } = staging.bodies[body]!;
    passes.tell(
      stagingFinding({
        kind: "uncalculated",
        segments: ["course", "onto"],
        value: id,
        expected: "A ground, or one open cord between two still holds that carries what moves here alone",
        reason: `${id} states no ground, and its loose part hangs as it is loaded. ${deck} The way takes no height from it.`,
        fix: "State the rise of each piece over the loaded deck, or name a body with a ground.",
      }),
    );
    return [];
  });
  return grounds.length === 0 && decks.length === 0
    ? { course: plain, heights: null }
    : {
        course,
        heights: { grounds, ...(decks.length > 0 ? { decks } : {}), span: spanOnGround(passes, staging, frame) },
      };
}

type Course = AutoMovieKinematicsPathLaying.ICourse;

function isWorld(frame: IAutoMovieResolvedFrame): boolean {
  if (frame.type !== "fixed" || frame.body !== -1) return false;
  const { position, rotation: { x, y, z } } = frame.transform;
  return [position.x, position.y, position.z, x, y, z].every(
    (one) => one === 0,
  );
}

/**
 * Metres of ground on which something stands: between the outermost ends that bear its link, or else as
 * wide as the solids of the link are. What has neither feels every form that the tolerance knows.
 */
function spanOnGround(
  { prepareClearance }: Pick<IPasses, "prepareClearance">,
  { bodies, staging: { tolerance } }: IAutoMovieResolvedStaging,
  frame: IAutoMovieResolvedFrame,
): number {
  const link = rigidFrameLink(frame);
  if (link === null) return tolerance.distance;
  const { rig } = bodies[link.body]!;
  const places: readonly IAutoMovieVector3[] = rig.carriers
    .filter((carrier) => carrier.link === link.link)
    .flatMap(({ ends }) => [...ends])
    .filter((end) => rig.ends[end]!.from === link.link)
    .map((end) => ({ ...rig.rig.ends![end]!.rest.position, y: 0 }));
  const apart: number = Math.max(
    0,
    ...places.flatMap((one, index) =>
      places.slice(index + 1).map((other) => AutoMovieGeometryVector3.distance(one, other)),
    ),
  );
  if (apart > tolerance.distance) return apart;
  const { balls } = prepareClearance("width", { rigs: [rig] }).value!.bodies;
  return Math.max(tolerance.distance, 2 * balls[4 * link.link + 3]!);
}
