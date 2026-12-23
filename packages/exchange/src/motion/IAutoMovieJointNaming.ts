/** How one convention names the joints of a rig. */
export interface IAutoMovieJointNaming<Joint extends string = string> {
  /** Name of the convention. */
  name: string;

  /**
   * The joint that a node name stands for.
   *
   * @param name Name as the file writes it.
   * @param canonical The same name in the rig's canonical spelling.
   * @returns The joint, or `undefined` if the convention has no such name.
   */
  jointOf(name: string, canonical: string): Joint | undefined;

  /** Whether the convention counts only if it names every main joint. */
  complete?: boolean;
}
