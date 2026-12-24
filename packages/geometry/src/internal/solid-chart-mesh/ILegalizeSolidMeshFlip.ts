import type { IAutoMovieSolidMeshPlan } from "../../geometry/solid/IAutoMovieSolidMeshPlan";


/** Two incident triangles after choosing the alternative diagonal. */
export interface ILegalizeSolidMeshFlip {
  first: IAutoMovieSolidMeshPlan.ITriangle;
  second: IAutoMovieSolidMeshPlan.ITriangle;
}
