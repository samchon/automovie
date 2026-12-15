/** An obstacle overlapped in a contact. */
export interface IAutoMovieCrowdAgentObstacleContact {
  /** Selects the input obstacles array. */
  kind: "obstacle";

  /** Obstacle's zero-based index in the original input order. */
  index: number;
}
