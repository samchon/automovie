import type {
  IAutoMovieResolvedRig,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IMovedBody } from "./IMovedBody";
import type { IWrench } from "./IWrench";

/** A body in motion with what has to act on each of its links for it to move so. */
export interface IWeighedBody {
  /** Number of the body. */
  readonly body: number;
  readonly rig: IAutoMovieResolvedRig;
  readonly moved: IMovedBody;

  /** Kilograms. */
  readonly mass: number;

  /** Its centre of mass in the world. All moments of `wrenches` are about it. */
  readonly centre: IAutoMovieVector3;

  /** Which links load the root. All do when nothing has come off. */
  readonly attached: Uint8Array | null;

  /** For each link the force and the moment that its own mass needs, with its weight borne. */
  readonly wrenches: readonly IWrench[];
}
