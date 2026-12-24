/**
 * What one measured saloon and the standards of a cabin give, metres. A car whose author and whose
 * class state nothing else takes them.
 *
 * - `rocker`, `belt`, `window`, `rearDoor`: the lower body edge at the middle pillar over the
 *   ground, the belt line over that edge, the side window over the belt line, and the rear door's
 *   trailing edge behind the front door's leading one: 2018 Honda Accord, NHTSA report M20185302,
 *   data sheet 10.
 * - `pillarSeat`, `rearSeat`: the driver's seating reference ahead of the middle pillar, and the
 *   rear one ahead of the rear door's trailing edge: the same report, data sheet 3.
 * - `doorAxle`, `doorLead`, `doorSpan`: the front door's lower leading edge behind the front axle
 *   and behind the firewall, and its length at its foot, as differences of places ahead of the rear
 *   bumper: 2023 Honda Accord LX, NHTSA report NCAP-MGA-23-030, data sheets 1 and 12.
 * - `occupant`: a seat's middle beside that of the car: SAE J826 (1995), 5.3.4.
 * - `foot`: the right foot beside the occupant's middle, half of 254 mm: ISO 6549:1999, 5.7.2.1.
 * - `ball`: from the heel to the ball of the foot along the pedal: SAE J1516, 3.3.4.
 * - `wheelAft`, `wheelHeight`: the steering wheel's middle behind the ball of the foot and over the
 *   heel: Park et al. 2018, p. 827.
 */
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
