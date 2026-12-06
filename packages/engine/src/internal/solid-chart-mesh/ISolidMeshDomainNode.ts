import type { AutoMovieVector2Tuple } from "@automovie/interface";

/*
 * Original identity and its temporary ordered domain-cover occurrence.
 */
export interface ISolidMeshDomainNode {
  /*
   * Existing source or newly reserved grid ID.
   */
  id: number;
  /*
   * Lifted coordinate used only to order one domain side.
   */
  point: Readonly<AutoMovieVector2Tuple>;
}
