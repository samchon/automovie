import { IAutoMovieSemanticMaskEntry } from "@automovie/interface";

/*
 * One entity awaiting a colour.
 */
export interface IClaim {
  id: string;
  kind: IAutoMovieSemanticMaskEntry["kind"];
  label: string | null;
  owner: string | null;
  nodes: string[];
  slot: IAutoMovieSemanticMaskEntry["slot"];
}
