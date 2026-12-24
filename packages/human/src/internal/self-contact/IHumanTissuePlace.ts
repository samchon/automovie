import type { IHumanTissue } from "./IHumanTissue";

/** Where one side of a contact is pressed deepest, and what lies under it. */
export interface IHumanTissuePlace {
  /** Vertex of the combined skin and part buffer. */
  readonly vertex: number;

  /** The tissue there. `null` for a part without a bone that states no tissue of its own. */
  readonly tissue: IHumanTissue | null;
}
