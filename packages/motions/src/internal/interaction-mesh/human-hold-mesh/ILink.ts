/**
 * A bone and its parent, by their indices, and the rest length between them.
 */
export interface ILink {
  from: number;
  to: number;
  length: number;
}
