/** Parts of a rig by their numbers: whole links, and single solids in the order of the rig. */
export interface IRigParts {
  readonly links: readonly number[];
  readonly solids: readonly number[];
}
