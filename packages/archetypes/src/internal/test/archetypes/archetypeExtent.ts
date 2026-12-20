import { AutoMovieGeometryPhysics } from "@automovie/geometry";
import type { AutoMovieArchetype } from "../../../index";

import type {
  IAutoMoviePhysicalShape,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * The interval an archetype's colliders cover along a model axis: how a length, a height or a diameter is measured on the produced thing itself.
 *
 * @param archetype The archetype or its colliders at the pose being measured.
 * @param axis The model axis.
 * @param parts The ids of the parts measured; every part when absent.
 * @throws {Error} When no collider is measured, or a named part has none, so a renamed or removed part cannot pass a one-sided bound.
 *
 * @returns The lowest and highest coordinate along the axis, metres.
 */
export function archetypeExtent(
  archetype: AutoMovieArchetype | readonly IAutoMoviePhysicalShape[],
  axis: "x" | "y" | "z",
  parts?: readonly string[],
): { low: number; high: number; size: number } {
  const direction: IAutoMovieVector3 = {
    x: axis === "x" ? 1 : 0,
    y: axis === "y" ? 1 : 0,
    z: axis === "z" ? 1 : 0,
  };
  const origin: IAutoMovieRigidTransform = {
    position: { x: 0, y: 0, z: 0 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
  };
  let low: number = Infinity;
  let high: number = -Infinity;
  const measured: Set<string> = new Set();
  for (const shape of "shapes" in archetype ? archetype.shapes() : archetype) {
    if (parts !== undefined && !parts.includes(shape.id)) continue;
    measured.add(shape.id);
    const [from, to]: readonly [number, number] =
      AutoMovieGeometryPhysics.preparePhysicalShapeSpan(shape)(origin, direction);
    low = Math.min(low, from);
    high = Math.max(high, to);
  }
  const missing: readonly string[] = (parts ?? []).filter(
    (id: string): boolean => !measured.has(id),
  );
  if (measured.size === 0 || missing.length !== 0)
    throw new Error(
      `No collider to measure for ${missing.length !== 0 ? missing.join(", ") : "the archetype"}`,
    );
  return { low, high, size: high - low };
}
