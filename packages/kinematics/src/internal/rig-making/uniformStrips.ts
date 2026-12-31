import { AutoMovieGeometryRigidTransform } from "@automovie/geometry";
import type { IAutoMoviePhysicalShape, IAutoMovieVector3 } from "@automovie/interface";

import { sameValue } from "../motion-measuring/sameValue";
import type { IModelSource } from "./IModelSource";

const AXES = ["x", "y", "z"] as const;

/**
 * Recover one rectangular blank cut into parallel strips by the model.
 *
 * The solids have to share both transverse dimensions, frame orientation,
 * material, mass per unit length and declaration. Their closed intervals
 * along the remaining axis must meet exactly with no overlap. A stack across
 * the thickness or a join that changes the fabric still needs its own mesh.
 */
export function uniformStrips(
  source: IModelSource,
  parts: readonly string[],
): IAutoMoviePhysicalShape | null {
  const first = parts[0]!;
  const box = source.solids[first]?.[0];
  if (box?.kind !== "box") return null;
  const { halfExtents: half, transform } = box;
  const local = AutoMovieGeometryRigidTransform.prepareLocalPoint(transform);
  const strips: { centre: IAutoMovieVector3; size: IAutoMovieVector3; mass: number }[] = [];
  for (const part of parts) {
    const solids = source.solids[part];
    if (solids?.length !== 1) return null;
    const next = solids[0]!;
    if (next.kind !== "box" || next.material !== box.material ||
        !sameValue(next.transform.rotation, transform.rotation) ||
        !sameValue(source.yields[part], source.yields[first])) return null;
    strips.push({ centre: local(next.transform.position), size: next.halfExtents, mass: source.masses[part] ?? 0 });
  }
  const along = AXES.find((axis) => strips.some(({ centre }) => centre[axis] !== 0));
  if (!along) return null;
  const density = strips[0]!.mass / half[along];
  if (!Number.isFinite(density) || density <= 0) return null;
  for (const { centre, size, mass: other } of strips) {
    if (size[along] <= Math.min(size.x, size.y, size.z)) return null;
    if (AXES.some((axis) => axis !== along && (centre[axis] !== 0 || half[axis] !== size[axis]))) return null;
    if (other / size[along] !== density) return null;
  }
  strips.sort((a, b) => a.centre[along] - b.centre[along]);
  const start = strips[0]!.centre[along] - strips[0]!.size[along];
  let end = start;
  for (const { centre, size } of strips) {
    if (centre[along] - size[along] !== end) return null;
    end = centre[along] + size[along];
  }
  const width = (end - start) / 2;
  const position = AutoMovieGeometryRigidTransform.preparePoint(transform)({
    x: 0, y: 0, z: 0, [along]: start + width,
  });
  return { ...box, halfExtents: { ...half, [along]: width }, transform: { ...transform, position } };
}
