/** The link in whose axes the root of a held body is curved. */
export interface IPoseHolder {
  /** Number of its body. */
  readonly body: number;

  /** Number of the link. */
  readonly link: number;
}
