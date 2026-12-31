import {
  AutoMovieGeometryMath,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieKinematicsMassSupport } from "../../services/AutoMovieKinematicsMassSupport";
import { FRICTION_EDGES } from "./FRICTION_EDGES";
import type { IBoundedWriter } from "./IBoundedWriter";
import type { ILevelFrame } from "./ILevelFrame";
import { prepareLevelFrame } from "./prepareLevelFrame";

/**
 * Bound the unknown forces of the corners of one contact.
 *
 * Each corner stays inside a pyramid in the round friction cone. A greatest and a stated
 * force count for the sum of all corners along the normal. So does a pull: each corner has an
 * unknown part of it, and all parts together are at most the whole.
 *
 * While it slides the force of each corner along the plane is that of friction in motion. It lies
 * between the parts of what presses there and of the pull with it, against the slip. What an axle
 * passes on bounds the sum of all corners along its way.
 *
 * When `scalar` is true, each corner has a single signed normal-magnitude unknown (`f = fn * normal`)
 * so tangential zero equalities hold by construction and are omitted.
 *
 */
export function stateContactRows(
  { normal, friction, pull, most, force, slides, passes }: Pick<AutoMovieKinematicsMassSupport.IContact, "normal" | "friction" | "pull" | "most" | "force" | "slides" | "passes">,
  first: number,
  count: number,
  parts: number | null,
  unit: number,
  scalar: boolean,
  { term, finish }: IBoundedWriter,
): void {
  if (!normal) return;
  const width: number = scalar ? 1 : 3;
  function along(column: number, way: IAutoMovieVector3): void {
    if (scalar) term(column, AutoMovieGeometryVector3.dot(way, normal!));
    else {
      term(column, way.x);
      term(column + 1, way.y);
      term(column + 2, way.z);
    }
  }
  function total(way: IAutoMovieVector3, lower: number, upper: number): void {
    for (let i: number = 0; i < count; ++i) along(first + width * i, way);
    finish(lower, upper, unit);
  }
  if (most !== null) total(normal, -Infinity, most);
  if (force !== null) total(normal, force, force);
  if (passes && (passes.least > -Infinity || passes.most < Infinity))
    total(passes.along, passes.least, passes.most);
  if (pull === Infinity) return;

  const held: number = pull ?? 0;
  if (parts !== null) {
    for (let i: number = 0; i < count; ++i) {
      term(parts + i, 1);
      finish(0, Infinity, 1);
    }
    for (let i: number = 0; i < count; ++i) term(parts + i, 1);
    finish(-Infinity, 1, 1);
  }
  const down: IAutoMovieVector3 = AutoMovieGeometryVector3.scale(normal, -1);
  const inside: number = (friction ?? 0) * INSET;
  const frame: ILevelFrame | null =
    scalar || slides || friction === Infinity
      ? null
      : prepareLevelFrame(normal);
  const facets: readonly IAutoMovieVector3[] = frame && friction
    ? EDGES.map(({ x, z }) => frame.leave({ x, y: -inside, z }))
    : [];
  for (let corner: number = 0; corner < count; ++corner) {
    const column: number = first + width * corner;
    function bind(way: IAutoMovieVector3, factor: number): void {
      along(column, way);
      if (parts !== null) term(parts + corner, -factor * held);
      finish(-Infinity, parts !== null ? 0 : factor * held, unit);
    }
    bind(down, 1);
    if (scalar) continue;
    if (slides) {
      const { against, friction: moved } = slides;
      const way: IAutoMovieVector3 = AutoMovieGeometryVector3.addScaled(against, normal, -moved);
      along(column, AutoMovieGeometryVector3.cross(normal, against));
      finish(0, 0, unit);
      along(column, way);
      finish(0, held ? Infinity : 0, unit);
      if (held) {
        bind(way, moved);
        along(column, against);
        finish(0, Infinity, unit);
      }
    } else if (frame && !friction) {
      along(column, frame.leave({ x: 1, y: 0, z: 0 }));
      finish(0, 0, unit);
      along(column, frame.leave({ x: 0, y: 0, z: 1 }));
      finish(0, 0, unit);
    } else for (const facet of facets) bind(facet, inside);
  }
}

/** Directions of the inscribed regular friction polygon in its tangent plane. */
const INSET: number = AutoMovieGeometryMath.cos(Math.PI / FRICTION_EDGES);
const EDGES: readonly IAutoMovieVector3[] = Array.from(
  { length: FRICTION_EDGES },
  (_, edge): IAutoMovieVector3 => {
    const angle: number = (Math.PI * (2 * edge + 1)) / FRICTION_EDGES;
    return { x: AutoMovieGeometryMath.cos(angle), y: 0, z: AutoMovieGeometryMath.sin(angle) };
  },
);
