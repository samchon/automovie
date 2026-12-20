/**
 * Fewest equal sides, at least three, whose middles lie at most `tolerance`
 * under a circle of the given radius.
 *
 * A side that turns by `2 acos(1 - tolerance / radius)` lies that far under it:
 * `steps_per_360` in `ClipperOffset::DoGroupOffset` of Clipper2 `4be4655`
 * (`CPP/Clipper2Lib/src/clipper.offset.cpp`).
 */
export function sidesPlantingLimb(radius: number, tolerance: number): number {
  return tolerance >= radius
    ? 3
    : Math.max(3, Math.ceil(Math.PI / Math.acos(1 - tolerance / radius)));
}
