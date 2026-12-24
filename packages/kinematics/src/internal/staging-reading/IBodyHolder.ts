/** What a body is fixed to as a whole, so that it has no place of its own. */
export interface IBodyHolder {
  /** Number of the link of the body at which it is held. */
  readonly link: number;

  /** Number of the body that holds it, -1 for the world. */
  readonly holder: number;

  /** Number of the link that holds it, -1 for the world. */
  readonly on: number;
}
