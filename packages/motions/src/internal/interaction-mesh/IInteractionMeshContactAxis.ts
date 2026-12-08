/**
 * One axis of a contact.
 */
export interface IInteractionMeshContactAxis {
  a: number;
  b: number;
  offset: number;
  index: readonly number[];
}
