import { AutoMovieGeometryMath as Math3 } from "@automovie/geometry";
import type { IAutoMovieResolvedContact, IAutoMovieVector3 as Vector } from "@automovie/interface";

import type { ILevelFrame } from "./ILevelFrame";
import type { IMassRow } from "./IMassRow";
import { FRICTION_EDGES } from "./FRICTION_EDGES";
import { prepareLevelFrame } from "./prepareLevelFrame";

/**
 * Bound the unknown forces of the corners of one contact.
 *
 * Each corner stays inside a pyramid in the round friction cone. A greatest and a stated
 * force count for the sum of all corners along the normal. So does a pull: each corner has an
 * unknown part of it, and all parts together are at most the whole.
 *
 * @param firsts Unknown of the x of each corner's force. Those of y and z follow it.
 * @param parts Unknown of each corner's part of the pull, or `null` where one corner has it.
 * @param unit Unit of force, newtons.
 * @param stated Whether a stated force counts.
 */
export function stateContactRows(
  { normal, friction, pull, most, force }: Pick<IAutoMovieResolvedContact, "normal" | "friction" | "pull" | "most" | "force">,
  firsts: readonly number[],
  parts: readonly number[] | null,
  unit: number,
  stated: boolean,
): readonly IMassRow[] {
  if (!normal) return [];
  const rows: IMassRow[] = [];
  const along = (first: number, { x, y, z }: Vector): readonly (readonly [number, number])[] => [[first, x], [first + 1, y], [first + 2, z]];
  const all: readonly (readonly [number, number])[] = firsts.flatMap((first) => along(first, normal));
  if (most !== null) rows.push({ on: all, lower: -Infinity, upper: most, unit });
  if (force !== null && stated) rows.push({ on: all, lower: force, upper: force, unit });
  if (pull === Infinity) return rows;

  const held: number = pull ?? 0;
  if (parts) {
    for (const part of parts) rows.push({ on: [[part, 1]], lower: 0, upper: Infinity, unit: 1 });
    rows.push({ on: parts.map((part) => [part, 1] as const), lower: -Infinity, upper: 1, unit: 1 });
  }
  const { leave }: ILevelFrame = prepareLevelFrame(normal);
  for (const [corner, first] of firsts.entries()) {
    /** Bound a sum that a pull raises by a factor of it. */
    const bind = (way: Vector, factor: number): void => {
      rows.push(parts
        ? { on: [...along(first, way), [parts[corner]!, -factor * held]], lower: -Infinity, upper: 0, unit }
        : { on: along(first, way), lower: -Infinity, upper: factor * held, unit });
    };
    bind({ x: -normal.x, y: -normal.y, z: -normal.z }, 1);
    if (friction === Infinity) continue;
    if (!friction) {
      for (const axis of [{ x: 1, y: 0, z: 0 }, { x: 0, y: 0, z: 1 }]) rows.push({ on: along(first, leave(axis)), lower: 0, upper: 0, unit });
      continue;
    }
    const inside: number = friction * Math3.cos(Math.PI / FRICTION_EDGES);
    for (let edge: number = 0; edge < FRICTION_EDGES; ++edge) {
      const angle: number = (Math.PI * (2 * edge + 1)) / FRICTION_EDGES;
      bind(leave({ x: Math3.cos(angle), y: -inside, z: Math3.sin(angle) }), inside);
    }
  }
  return rows;
}
