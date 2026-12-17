import type { IQuadrupedRootCircle } from "./IQuadrupedRootCircle";

/** Visit both root displacements where two sagittal angle limits meet. */
export function intersectQuadrupedRootCircles(
  first: IQuadrupedRootCircle,
  other: IQuadrupedRootCircle,
  visit: (height: number, shift: number) => void,
): void {
  const { y, z, radius } = first;
  const dy: number = other.y - y;
  const dz: number = other.z - z;
  const length: number = Math.hypot(dy, dz);
  if (
    length === 0 ||
    length > radius + other.radius ||
    length < Math.abs(radius - other.radius)
  )
    return;
  const along: number = (length * length +
    (radius -
    other.radius) * (radius +
    other.radius)) /
    (2 *
    length);
  const half: number = Math.sqrt(
    Math.max(0, (radius - along) * (radius + along)),
  );
  visit(
    y + (along * dy - half * dz) / length,
    z + (along * dz + half * dy) / length,
  );
  visit(
    y + (along * dy + half * dz) / length,
    z + (along * dz - half * dy) / length,
  );
}
