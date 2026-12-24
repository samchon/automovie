import type { IAutoMovieSolidMesh } from "../../geometry/solid/IAutoMovieSolidMesh";


/** The numerical fields the parity and metric readings consume. */
export type SolidMeshLoopChart = Pick<IAutoMovieSolidMesh.ILoop, "kind" | "chart">;
