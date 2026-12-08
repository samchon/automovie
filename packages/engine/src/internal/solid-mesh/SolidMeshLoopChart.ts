import type { IAutoMovieSolidMesh } from "@automovie/interface";

/** The numerical fields the parity and metric readings consume. */
export type SolidMeshLoopChart = Pick<IAutoMovieSolidMesh.ILoop, "kind" | "chart">;
