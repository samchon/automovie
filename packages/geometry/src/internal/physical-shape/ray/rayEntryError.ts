import type { IPhysicalShapeRaySpan } from "./IPhysicalShapeRaySpan";

/** A refined crossing still rounds the root and its final quotient. */
export function rayEntryError(span: IPhysicalShapeRaySpan): number {
  return span.error ?? (2 * Number.EPSILON * Math.abs(span.enter) + Number.MIN_VALUE);
}
