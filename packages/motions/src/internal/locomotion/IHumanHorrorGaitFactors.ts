/*
 * Horror and fantasy gaits as screen exaggerations of pathological walks (Perry
 * and Burnfield, Gait Analysis, 2nd ed., 2010): the shamble drags a stiff leg
 * whose foot barely clears the floor and stands on it briefly, the trunk
 * leaning and the arms hanging still; the lurch keeps one knee stiff at a slow
 * cadence, swinging that leg out with the trunk upright and the arms still; the
 * stalk creeps on deeply bent knees with the trunk hunched. Each is a walk
 * under a name of its own, so it keeps the walk's cuts and yields and the
 * walk's seeded tempo, so a crowd of them falls out of step. Every factor is a
 * provisional stage reading.
 */
/**
 * The factors of the three gaits (provisional stage readings): each gait's
 * Froude number, its step as a share of the walking step, its trunk lean in
 * degrees, its pelvis drop in hip heights and its arms' swing as a share of a
 * walk's.
 */
export interface IHumanHorrorGaitFactors {
  /**
   * The gait's Froude number.
   */
  froude: number;

  /**
   * The step, a share of the walking step at that Froude number.
   */
  step: number;

  /**
   * The trunk's forward lean, degrees.
   */
  lean: number;

  /**
   * How far the pelvis rides below a walk's, hip heights.
   */
  drop: number;

  /**
   * The arms' swing, a share of a walk's.
   */
  swing: number;
}
