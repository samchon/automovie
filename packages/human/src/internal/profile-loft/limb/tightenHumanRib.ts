import { probeHumanSize } from "./probeHumanSize";

/** Steps of Newton's method for a rib between the waist and the chest. The next round goes on from where they end. */
const TIGHTENED: number = 3;
/** Millimetres and squareness by which that rib is moved to read what each of the two changes. */
const STEP: { readonly radius: number; readonly corners: number } = {
  radius: 0.01,
  corners: 1e-4,
};

/**
 * Adjust the radius to close a tape and use only available corner relief
 * to meet a lateral bound. An open bound leaves the radius as the sole unknown.
 *
 * @param read Excess tape and lateral displacement in millimetres.
 * @param room Available increase in squareness above the interpolated section.
 */
export function tightenHumanRib(
  read: (radius: number, corners: number) => readonly [tape: number, past: number],
  radius: number, last: number, room: number, tapeTolerance: number, sideTolerance: number,
): readonly [radius: number, corners: number] {
  let corners: number = Math.min(room, last);
  for (let trial: number = 0; trial < TIGHTENED; ++trial) {
    const [tape, past] = read(radius, corners);
    const rested: boolean = corners === 0 && past <= 0 || corners === room && past >= 0 || past === -Infinity;
    if (Math.abs(tape) <= tapeTolerance && (rested || Math.abs(past) <= sideTolerance)) break;
    const [longer, wider] = read(radius + STEP.radius, corners);
    const tapeByRadius: number = (longer - tape) / STEP.radius;
    // Without a lateral target or a free corner only the radius
    // answers the tape. In particular, never difference two open limits.
    if (past === -Infinity || room === 0) {
      radius -= tape / tapeByRadius;
      continue;
    }
    const pastByRadius: number = (wider - past) / STEP.radius;
    const probe: number = probeHumanSize(corners, 0, room, STEP.corners);
    const [turnedTape, turnedPast] = read(radius, probe);
    const tapeByCorners: number = (turnedTape - tape) / (probe - corners);
    const pastByCorners: number = (turnedPast - past) / (probe - corners);
    const whole: number = tapeByRadius * pastByCorners - pastByRadius * tapeByCorners;
    // A longer radius lengthens both, and squarer corners the tape alone.
    const target: number = whole < 0
      ? corners + (pastByRadius * tape - tapeByRadius * past) / whole
      : corners;
    const to: number = Math.min(room, Math.max(0, target));
    radius -= (tape + tapeByCorners * (to - corners)) / tapeByRadius;
    corners = to;
  }
  return [radius, corners];
}
