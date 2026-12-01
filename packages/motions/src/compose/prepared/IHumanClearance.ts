/*
 * How far two of a body's parts may still travel before they pass deeper into
 * each other than the body's own give.
 */
export interface IHumanClearance {
  /* One part's index in the body's audited segments. */
  part: number;

  /* The other's. */
  other: number;

  /* The room, metres; none or negative where they already do. */
  room: number;
}
