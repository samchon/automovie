import type {
  IAutoMovieSolidMesh,
  IAutoMovieSolidSurface,
} from "@automovie/interface";

import { SOLID_MESH_AUTHORITIES } from "./SOLID_MESH_AUTHORITIES";

/** Evaluators indexed exactly like registered owners when provenance is requested. */
export interface ISolidMeshWithAuthorities extends IAutoMovieSolidMesh.IMesh {
  [SOLID_MESH_AUTHORITIES]?: IAutoMovieSolidSurface[];
}
