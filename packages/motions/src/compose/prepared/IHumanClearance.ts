import type { IAutoMoviePose } from "@automovie/interface";

/*
 * The pairs of a body's parts kept apart, and how far the two parts of each may
 * still travel before they pass deeper into each other than the body's own
 * give.
 */
export interface IHumanClearance {
  /* The pairs. */
  pairs: readonly IHumanClearance.IPair[];

  /* Whether any pair holds each of the body's audited segments. */
  held: readonly boolean[];

  /* Each pair's room in a pose, metres; none or negative where they already do. */
  rooms: (pose: IAutoMoviePose) => readonly number[];
}

export namespace IHumanClearance {
  /* Two parts. */
  export interface IPair {
    /* One part's index in the body's audited segments. */
    part: number;

    /* The other's. */
    other: number;
  }
}
