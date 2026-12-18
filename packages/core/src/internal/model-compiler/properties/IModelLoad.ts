import type { IAutoMovieQuaternion, IAutoMovieVector3 } from "@automovie/interface";

import type { IModelSolid } from "../IModelSolid";

/** A declared part or line as its model's mass divides over it. */
export interface IModelLoad {
  /** The declared id. */
  readonly id: string;

  /** Its solids, placed in the model; none for a drawn surface. */
  readonly solids: readonly IModelLoad.ISolid[];

  /** Volume of all its solids, cubic metres. */
  readonly volume: number;

  /** Centre of that volume in the model, metres. */
  readonly centre: IAutoMovieVector3;

  /** Volume times relative density. */
  readonly weight: number;

  /** The stated share, or `null`. */
  readonly share: number | null;

  /** The stated mass, kilograms, or `null`. */
  readonly mass: number | null;

  /** The part whose mass per volume it takes, or `null`. */
  readonly like: string | null;
}
export namespace IModelLoad {
  /** One placed solid. */
  export interface ISolid {
    /** The solid in its own frame. */
    readonly solid: IModelSolid;

    /** Centre of its volume in the model, metres. */
    readonly centre: IAutoMovieVector3;

    /** Rotation from its principal axes to the model's. */
    readonly rotation: IAutoMovieQuaternion;
  }
}
