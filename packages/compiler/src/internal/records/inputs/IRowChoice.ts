/**
 * How a row states when it stands. Its field holds one test, or a list of tests that all
 * have to hold. A test admits some values of one variable.
 */
export interface IRowChoice {
  /** The field of the row that holds the tests. */
  readonly field: string;

  /** The field of a test that names its variable. */
  readonly variable: string;

  /** The field of a test that holds what it admits: one value, or a list of them. */
  readonly admits: string;
}
