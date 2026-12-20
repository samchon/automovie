import type { IAutoMovieDeliveryCrop, IAutoMovieShot } from "../cinematics";
import type { IAutoMovieCompilerUse } from "../compiler";
import type { IAutoMovieExportEvaluation } from "../export";
import type { IAutoMovieScene } from "../scene";
import type { IAutoMovieFilmShotKey } from "./IAutoMovieFilmShotKey";

/** A staged scene with an optional camera from a shot on that scene. */
export interface IAutoMovieFilmDeliveryScene {
  readonly type: "scene";
  readonly scene: IAutoMovieCompilerUse<IAutoMovieScene>;
  readonly evaluation: IAutoMovieExportEvaluation;
  /** Omit for a scene without a camera. Reject a shot from another scene. */
  readonly camera?: IAutoMovieFilmDeliveryScene.ICamera;
}

export namespace IAutoMovieFilmDeliveryScene {
  export interface ICamera {
    readonly shot: string | IAutoMovieFilmShotKey | IAutoMovieShot;

    /**
     * Width divided by height before applying the crop.
     *
     * @exclusiveMinimum 0
     */
    readonly aspectRatio: number;

    /** Omit for the full delivery gate. Invalid windows refuse. */
    readonly crop?: Readonly<IAutoMovieDeliveryCrop>;
  }
}
