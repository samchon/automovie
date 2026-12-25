import {
  AutoMovieGeometryMath as Math3,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type { IAutoMovieVector3 as Vector } from "@automovie/interface";

import type { AutoMovieKinematicsMassSupport } from "../../services/AutoMovieKinematicsMassSupport";
import { FRICTION_EDGES } from "./FRICTION_EDGES";
import type { ILevelFrame } from "./ILevelFrame";
import type { IMassRow } from "./IMassRow";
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
 * @param firsts Unknown of the x of each corner's force (or scalar normal magnitude when `scalar`).
 * @param parts Unknown of each corner's part of the pull, or `null` where one corner has it.
 * @param unit Unit of force, newtons.
 * @param stated Whether a stated force counts.
 * @param scalar Whether each corner uses one signed scalar normal unknown instead of 3D Cartesian force.
 */
export function stateContactRows(
  { normal, friction, pull, most, force, slides, passes }: Pick<AutoMovieKinematicsMassSupport.IContact, "normal" | "friction" | "pull" | "most" | "force" | "slides" | "passes">,
  firsts: readonly number[],
  parts: readonly number[] | null,
  unit: number,
  stated: boolean,
  scalar: boolean = false,
): readonly IMassRow[] {
  if (!normal) return [];
  const rows: IMassRow[] = [];
  if (scalar) {
    const nDot: number = V.dot(normal, normal);
    const all: readonly (readonly [number, number])[] = firsts.map(
      (first) => [first, nDot] as const,
    );
    if (most !== null)
      rows.push({ on: all, lower: -Infinity, upper: most, unit });
    if (force !== null && stated)
      rows.push({ on: all, lower: force, upper: force, unit });
    if (passes && (passes.least > -Infinity || passes.most < Infinity)) {
      const passDot: number = V.dot(passes.along, normal);
      rows.push({
        on: firsts.map((first) => [first, passDot] as const),
        lower: passes.least,
        upper: passes.most,
        unit,
      });
    }
    if (pull === Infinity) return rows;

    const held: number = pull ?? 0;
    if (parts) {
      for (const part of parts)
        rows.push({ on: [[part, 1]], lower: 0, upper: Infinity, unit: 1 });
      rows.push({
        on: parts.map((part) => [part, 1] as const),
        lower: -Infinity,
        upper: 1,
        unit: 1,
      });
    }
    for (const [corner, first] of firsts.entries()) {
      rows.push(
        parts
          ? {
              on: [
                [first, -nDot],
                [parts[corner]!, -held],
              ],
              lower: -Infinity,
              upper: 0,
              unit,
            }
          : {
              on: [[first, -nDot]],
              lower: -Infinity,
              upper: held,
              unit,
            },
      );
    }
    return rows;
  }
  const along = (
    first: number,
    { x, y, z }: Vector,
  ): readonly (readonly [number, number])[] => [
    [first, x],
    [first + 1, y],
    [first + 2, z],
  ];
  const all: readonly (readonly [number, number])[] = firsts.flatMap((first) =>
    along(first, normal),
  );
  if (most !== null)
    rows.push({ on: all, lower: -Infinity, upper: most, unit });
  if (force !== null && stated)
    rows.push({ on: all, lower: force, upper: force, unit });
  if (passes && (passes.least > -Infinity || passes.most < Infinity))
    rows.push({ on: firsts.flatMap((first) => along(first, passes.along)), lower: passes.least, upper: passes.most, unit });
  if (pull === Infinity) return rows;

  const held: number = pull ?? 0;
  if (parts) {
    for (const part of parts)
      rows.push({ on: [[part, 1]], lower: 0, upper: Infinity, unit: 1 });
    rows.push({
      on: parts.map((part) => [part, 1] as const),
      lower: -Infinity,
      upper: 1,
      unit: 1,
    });
  }
  const { leave }: ILevelFrame = prepareLevelFrame(normal);
  for (const [corner, first] of firsts.entries()) {
    /** Bound a sum that a pull raises by a factor of it. */
    const bind = (way: Vector, factor: number): void => {
      rows.push(
        parts
          ? {
              on: [...along(first, way), [parts[corner]!, -factor * held]],
              lower: -Infinity,
              upper: 0,
              unit,
            }
          : {
              on: along(first, way),
              lower: -Infinity,
              upper: factor * held,
              unit,
            },
      );
    };
    bind({ x: -normal.x, y: -normal.y, z: -normal.z }, 1);
    if (slides) {
      const { against, friction: moved } = slides;
      const way: Vector = V.addScaled(against, normal, -moved);
      rows.push({
        on: along(first, V.cross(normal, against)),
        lower: 0,
        upper: 0,
        unit,
      });
      rows.push({
        on: along(first, way),
        lower: 0,
        upper: held ? Infinity : 0,
        unit,
      });
      if (!held) continue;
      bind(way, moved);
      rows.push({ on: along(first, against), lower: 0, upper: Infinity, unit });
      continue;
    }
    if (friction === Infinity) continue;
    if (!friction) {
      for (const axis of [{ x: 1, y: 0, z: 0 }, { x: 0, y: 0, z: 1 }])
        rows.push({ on: along(first, leave(axis)), lower: 0, upper: 0, unit });
      continue;
    }
    const inside: number = friction * Math3.cos(Math.PI / FRICTION_EDGES);
    for (let edge: number = 0; edge < FRICTION_EDGES; ++edge) {
      const angle: number = (Math.PI * (2 * edge + 1)) / FRICTION_EDGES;
      bind(
        leave({ x: Math3.cos(angle), y: -inside, z: Math3.sin(angle) }),
        inside,
      );
    }
  }
  return rows;
}
