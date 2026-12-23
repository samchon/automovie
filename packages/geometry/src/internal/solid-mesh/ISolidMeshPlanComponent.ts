import type { IAutoMovieSolidMeshIncidence } from "../../geometry/solid/IAutoMovieSolidMeshIncidence";


/** A kept left boundary, classified in its own finite native cover. */
export interface ISolidMeshPlanComponent {
  /** Directed original-ID occurrences and cover lifts. */
  walk: IAutoMovieSolidMeshIncidence.IWalk;
  /** Whether the finite left probe is inside this zero-winding boundary. */
  outer: boolean;
}
