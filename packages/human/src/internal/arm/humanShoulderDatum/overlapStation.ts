export function overlapStation(acromion: number, receiver: number): number {
  return Math.min(acromion, receiver - GAP);
}

/*
 * Same original internal-overlap clearance, calibration mm; not a measured landmark.
 */
const GAP: number = 6;
