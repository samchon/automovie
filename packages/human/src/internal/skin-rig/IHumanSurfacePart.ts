/** What the readers of a finished skin know of one of its parts. */
export interface IHumanSurfacePart {
  /** Owner names on the skin: those of the left and the right one, or the one of a part in the middle. */
  readonly owners: readonly [string] | readonly [left: string, right: string];

  /** Region of the body that the part belongs to. */
  readonly region: "trunk" | "head" | "ear" | "arm" | "hand" | "leg" | "foot";

  /** The opening of the body whose wall the part is. Absent on outer skin. */
  readonly opening?: "eye" | "nose" | "mouth" | "ear";
}
