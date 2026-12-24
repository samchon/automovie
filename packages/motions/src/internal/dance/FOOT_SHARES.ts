/** Where the parts of a foot lie that a step is placed by, as shares of the foot's own length and breadth. */
export const FOOT_SHARES = {
  /** From the back of the heel to the ball, of the length: ANSUR II ball-of-foot length, 0.739 for women and 0.741 for men. */
  ball: 0.74,

  /** Half the breadth of the heel, of the breadth of the foot: ANSUR 1988 heel breadth, 0.69 of the foot's breadth. */
  heelHalf: 0.35,
} as const;
