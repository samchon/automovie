import type {
  IAutoMovieVector2,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IFacePlane } from "./IFacePlane";
import type { IRoomEchoes } from "./IRoomEchoes";

/** A face with everything that a way needs of it. */
export interface IReflector extends IFacePlane {
  /** Its outline on its plane, as `flatten` gives it. */
  readonly outline: readonly IAutoMovieVector2[];

  /** The corners of that outline in the world, on the plane. */
  readonly corners: readonly IAutoMovieVector3[];

  /** What a reflection at it leaves, or null where nothing comes back. */
  readonly loss: IRoomEchoes.ILoss | null;

  readonly patches: readonly {
    readonly outline: readonly IAutoMovieVector2[];
    readonly loss: IRoomEchoes.ILoss | null;
  }[];

  /** Whether any place of it gives something back. */
  readonly answers: boolean;
}
