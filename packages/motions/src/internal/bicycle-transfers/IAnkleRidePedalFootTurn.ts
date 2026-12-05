import type { IAutoMovieHumanLimbGoal } from "@automovie/interface";

/**
 * How a pedalling foot turns and where its ankle then lies.
 */
export interface IAnkleRidePedalFootTurn {
  /**
   * The turn about the ball, degrees, signed about the foot's across axis; 0
   * when the leg reaches the goal as it is.
   */
  degrees: number;

  /**
   * The ankle point, the foot's turn and its contact after the turn.
   */
  placement: Required<Pick<IAutoMovieHumanLimbGoal, Placement>>;

  /**
   * How far the turned ankle lies beyond the straight leg (thigh and shank,
   * hip to ankle), metres; 0 when the leg reaches it. Only a foot turned the
   * whole `ankling` can fall short.
   */
  shortfall: number;

  /**
   * The turned ankle's distance from the hip, metres.
   */
  distance: number;

  /**
   * The straight leg's length, hip to ankle, metres.
   */
  length: number;

  /**
   * The bent leg's reach the turn brings the ankle within, metres: the
   * straight leg with the knee kept `knee` bent.
   */
  reach: number;
}

/**
 * The alternatives of `Placement`'s site.
 */
type Placement = "point" | "rotation" | "contact";
