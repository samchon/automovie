import type { IAutoMovieModelDeclaration, IAutoMoviePartLine, IAutoMoviePartRef } from "@automovie/interface";

import type { PartPoint } from "./PartPoint";

/**
 * Round or flat line routed between two points on members of a mechanism that may move relative
 * to each other.
 */
export interface IPartLine
  extends Omit<
    IAutoMovieModelDeclaration.IBind<IAutoMoviePartLine, string>,
    "from" | "to" | "through"
  > {
  /** Starting anchor on a member in the model's rest frame. */
  readonly from: IPartLine.IEnd | IPartLine.IPort;

  /** Ending anchor on a member in the model's rest frame. */
  readonly to: IPartLine.IEnd | IPartLine.IPort;
}

export namespace IPartLine {
  /** Existing anchor, including a port projected onto a leaf. */
  export interface IPort {
    readonly port: IAutoMoviePartRef;
  }

  /** Point attached to a member of the mechanism in the model's rest frame. */
  export interface IEnd {
    /** Member that carries the anchor. Absent, `body`. */
    readonly on?: string;

    /** Position in the model's rest frame. */
    readonly at: PartPoint;
  }
}
