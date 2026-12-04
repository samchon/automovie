/**
 * The head and neck's comfortable share, degrees: a yaw of 60, between the 54
 * and 68 degrees of cervical rotation measured in crossing a street and
 * reversing a car (Bennett, Schenk and Simmons 2002, J Spinal Disord Tech
 * 15:307; Bible et al. 2010, J Spinal Disord Tech 23:15, 13 to 57 degrees
 * over daily tasks); the 40 down and 30 up have no measured source
 * (provisional).
 */
export const HUMAN_GAZE_HEAD: Readonly<IHumanGazeHeadShare> = {
  yaw: 60,
  down: 40,
  up: 30,
};

/**
 * The head and neck's comfortable share of a gaze, degrees.
 */
interface IHumanGazeHeadShare {
  yaw: number;
  down: number;
  up: number;
}
