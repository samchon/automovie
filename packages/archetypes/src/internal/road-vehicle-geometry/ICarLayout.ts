import type { AutoMovieArchetypeCar } from "../../vehicles/land/AutoMovieArchetypeCar";

/** A car's planes and seating package, metres in the car's space. */
export interface ICarLayout {
  /** The class. */
  kind: AutoMovieArchetypeCar.Kind;

  /** The driver's side: 1 for `+X`, -1 for `-X`. */
  side: -1 | 1;

  /** The class's dimensions; those of other classes are absent. */
  d: Readonly<Record<AutoMovieArchetypeCar.Dimension, number>>;

  /** Half the width. */
  half: number;

  /** The front bumper's station. */
  front: number;

  /** The rear bumper's station. */
  rear: number;

  /** The cabin floor's height, the heel's rest. */
  floor: number;

  /** The belt line's height, the doors' top edge and the windows' bottom. */
  belt: number;

  /** The side windows' top edge. */
  window: number;

  /** The roof's height. */
  top: number;

  /** The front doors' front edge, their hinges' station. */
  door: number;

  /** The middle pillar's station, or the van partition's cargo face. */
  pillar: number;

  /**
   * The rear of the passenger cabin: the rear pillar at the rear doors'
   * trailing edge, a pickup's cab back, a van's rear doors' inner face.
   */
  back: number;

  /** The footwell's forward end, at the windscreen's foot. */
  firewall: number;

  /** The driver's distance from the centre line, positive to the left. */
  driver: number;

  /** The front seating reference's station. */
  seat: number;

  /** The seat cushions' top. */
  cushion: number;

  /** The pedal plane's angle from the floor, degrees. */
  pedal: number;

  /** The ball of foot's station. */
  ball: number;

  /** The accelerator heel point's station, on the floor. */
  heel: number;
}
