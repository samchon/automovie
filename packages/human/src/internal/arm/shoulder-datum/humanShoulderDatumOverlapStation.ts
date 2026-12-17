/** Legacy column support station only; it never changes an anatomical acromion or GH datum. */
export function humanShoulderDatumOverlapStation(
  acromion: number,
  receiver: number,
): number {
  return Math.min(acromion, receiver - GAP);
}

/**
 * Same original internal-overlap clearance, calibration mm; not a measured landmark.
 */
const GAP: number = 6;
