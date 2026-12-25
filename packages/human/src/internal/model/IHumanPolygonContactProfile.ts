import type { IAutoMovieRig } from "@automovie/interface";

/** What decides which polygon parts can collide: the solids and the joints of the `rig` of the person. */
export type IHumanPolygonContactProfile = Pick<IAutoMovieRig, "links" | "joints">;
