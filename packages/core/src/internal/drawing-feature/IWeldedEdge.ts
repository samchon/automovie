import type { IWelded } from "./IWelded";

/*
 * A welded undirected edge, oriented from its smaller corner.
 */
export interface IWeldedEdge {
  from: IWelded;
  to: IWelded;
}
