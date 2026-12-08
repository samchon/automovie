import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieArchetypeCar } from "../../vehicles/AutoMovieArchetypeCar";

/**
 * The planes a car is built on, metres in the car's space.
 */
export interface ICarBodyLayout {
  /**
   * The class.
   */
  kind: AutoMovieArchetypeCar.Kind;

  /**
   * The driver's side: 1 for `+X`, -1 for `-X`.
   */
  side: number;

  /**
   * The drawn dimensions.
   */
  d: Readonly<Partial<Record<AutoMovieArchetypeCar.Dimension, number>>>;

  /**
   * Half the width.
   */
  half: number;

  /**
   * The front bumper's station.
   */
  front: number;

  /**
   * The rear bumper's station.
   */
  rear: number;

  /**
   * The cabin floor's height, the heel's rest.
   */
  floor: number;

  /**
   * The belt line's height, the doors' top edge and the windows' bottom.
   */
  belt: number;

  /**
   * The side windows' top edge.
   */
  window: number;

  /**
   * The roof's height.
   */
  top: number;

  /**
   * The bulkhead's station, `DOOR_LEAD` ahead of the front doors.
   */
  firewall: number;

  /**
   * The middle pillar's station, the front doors' rear edge, `DOOR_SPAN`
   * behind their front edge.
   */
  pillar: number;

  /**
   * The rear of the passenger cabin: the rear pillar at the rear doors'
   * trailing edge, a pickup's cab back, a van's rear doors' inner face.
   */
  back: number;

  /**
   * The driver's seating reference point.
   */
  reference: IAutoMovieVector3;

  /**
   * The driver's accelerator heel point, on the floor below the ball of
   * foot's pedal plane.
   */
  heel: IAutoMovieVector3;

  /**
   * The driver's ball of foot, `AutoMovieArchetypeCar.BALL` up the pedal
   * plane from the heel point.
   */
  ball: IAutoMovieVector3;

  /**
   * The pedal plane's angle from the floor, degrees
   * (`AutoMovieArchetypeCar.pedalPlane`).
   */
  pedal: number;

  /**
   * The steering wheel's centre: `AutoMovieArchetypeCar.WHEEL_AFT` behind the
   * ball of foot and `AutoMovieArchetypeCar.WHEEL_HEIGHT` above the heel
   * point.
   */
  wheel: IAutoMovieVector3;

  /**
   * The front doors' front edge, their hinges' station.
   */
  door: number;

  /**
   * The seat cushion's top under the reference point.
   */
  surface: number;
}
