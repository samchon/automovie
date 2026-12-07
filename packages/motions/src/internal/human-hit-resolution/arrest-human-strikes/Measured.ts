import type { IAutoMovieResolveContactEvents } from "@automovie/interface";

/**
 * A body's measures under the stops of a search.
 */
export type Measured = Omit<IAutoMovieResolveContactEvents.IBody, "id" | "stopped">;
