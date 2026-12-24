import type { IAutoMovieGltfInspection } from "../../../model/IAutoMovieGltfInspection";

/** The parts of a file that state which way its model faces. */
export type ITurnedModel = Pick<IAutoMovieGltfInspection, "nodes" | "takes">;
