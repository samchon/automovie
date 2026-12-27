import type { IAutoMovieMesh } from "@automovie/interface";

/** A realized part in the common frame of the shape and its contacts. */
export interface IFormPart {
  id: string;
  mesh: IAutoMovieMesh;
}
