import type {
  IAutoMovieQuaternion,
  IAutoMovieResolvedPose,
} from "@automovie/interface";
import type { AutoMoviePhysicsImpact } from "@automovie/physics";

import type { IPasses } from "../leg-solving/IPasses";

/** A body at the second of an impact, with what leads its new speeds back to its coordinates. */
export interface IImpactBody {
  /** The body as the impact takes it. */
  readonly body: AutoMoviePhysicsImpact.IBody;

  /** Its state before. */
  readonly pose: IAutoMovieResolvedPose.IBody & { readonly velocity: NonNullable<IAutoMovieResolvedPose.IBody["velocity"]>; readonly rates: Float64Array };

  /** Its links in the world. */
  readonly links: readonly IImpactBody.ILink[];

  /** The coordinate of each freedom, in the order of the freedoms. */
  readonly joints: readonly IImpactBody.IJoint[];

  /** What is assumed of the masses that an impact can move, each finding at the body. */
  readonly assumed: readonly IPasses.IFinding[];
}
export namespace IImpactBody {
  /** A link with its attitude. */
  export interface ILink extends AutoMoviePhysicsImpact.ILink {
    /** Its attitude in the world. */
    readonly rotation: IAutoMovieQuaternion;
  }

  /** A coordinate as a freedom of an impact. */
  export interface IJoint {
    /** Number of the coordinate. */
    readonly coordinate: number;

    /** Speed of the freedom for one unit of the rate of the coordinate. */
    readonly scale: number;
  }
}
