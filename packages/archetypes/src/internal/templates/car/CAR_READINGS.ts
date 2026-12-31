/** Measured saloon and cabin standard readings, metres. */
export const CAR_READINGS = {
  rocker: 0.176,
  belt: 0.745,
  window: 0.413,
  rearDoor: 2.059,
  pillarSeat: 0.262,
  rearSeat: 0.203,
  doorAxle: 3.9921 - 3.4135,
  doorLead: 3.804 - 3.4135,
  doorSpan: 3.4135 - 2.2585,
  occupant: 0.381,
  foot: 0.254 / 2,
  ball: 0.203,
  wheelAft: 0.55,
  wheelHeight: 0.646,
} as const;
