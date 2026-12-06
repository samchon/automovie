import type { IAutoMovieResolveContactEvents } from "@automovie/interface";

import type { IContactStriking } from "./IContactStriking";

/**
 * One independent connected contact island over a resolve span: its live
 * weapons in global live order, its bodies in global input order, and optional
 * round-0 island-local candidate body indices per weapon.
 */
export interface IContactIsland {
  readonly weapons: readonly IContactStriking[];
  readonly bodies: readonly IAutoMovieResolveContactEvents.IBody[];
  readonly candidates?: readonly (readonly number[])[];
}
