/**
 * The bytes up to which a part of a value, such as a vector, costs less to walk again than to remember.
 *
 * A larger part that several places of one value name is walked and charged once.
 */
export const SMALL_PART: number = 64;
