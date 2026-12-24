import type { IAutoMovieVector3 } from "@automovie/interface";

import type { ILevelContact } from "./ILevelContact";
import type { ILevelHold } from "./ILevelHold";

/** Everything that bears a group at one second of an answer, in level axes. */
export interface IHeldForces {
  /** Centre of mass, metres. */
  readonly centre: IAutoMovieVector3;

  /** The point that moments are told about, metres. */
  readonly about: IAutoMovieVector3;

  /** What all contacts give together, newtons and newton metres. */
  readonly force: IAutoMovieVector3;
  readonly moment: IAutoMovieVector3;

  /** What the contacts give whose force is no unknown of its own. */
  readonly open: { readonly force: IAutoMovieVector3; readonly moment: IAutoMovieVector3 };

  /** All contacts of the phase in their order. */
  readonly contacts: readonly ILevelContact[];

  /** Force of each corner of the contacts whose force is an unknown. */
  readonly limited: readonly { readonly contact: number; readonly corners: readonly IAutoMovieVector3[] }[];

  readonly holds: readonly {
    readonly hold: ILevelHold;

    /** Metres. */
    readonly place: IAutoMovieVector3;

    /** On this group. */
    readonly force: IAutoMovieVector3;
    readonly moment: IAutoMovieVector3 | null;
  }[];
}
