/** What a row of a constrained descent asks of its value. */
export const ConstrainedRow = {
  /** The value is zero. */
  equal: 0,
  /** The value is zero or below. */
  atMost: 1,
  /** Half the squared value is part of what is minimised. */
  preferred: 2,
} as const;
