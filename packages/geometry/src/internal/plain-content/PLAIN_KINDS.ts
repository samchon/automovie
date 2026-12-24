/**
 * The byte that stands before each written value and says what it is.
 *
 * `hole` is an index of a list that holds nothing, and `digested` stands for the digest
 * of a large part. `decodePlainContent` reads every kind but `digested`.
 */
export const PLAIN_KINDS = {
  hole: 0,
  undefined: 1,
  null: 2,
  false: 3,
  true: 4,
  number: 5,
  string: 6,
  list: 7,
  buffer: 8,
  map: 9,
  record: 10,
  bigint: 11,
  digested: 12,
} as const;
