import type {
  IAutoMovieCompilerEntityDraw,
  IAutoMovieCompilerFinding,
  IAutoMovieModel,
  IAutoMovieMotionInterval,
  IAutoMovieRenderSoftPropFrame,
  IAutoMovieResult,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "..";

/**
 * Coupled cloth-capsule momentum exchange preparation.
 *
 * @todo Waits for the engine's one simulation of bodies, soft bodies, contacts
 *   and attachments. Then that request replaces this query.
 */
export interface IAutoMovieCompilerClothExchange {
  /**
   * Prepare a cloth-capsule momentum exchange once and bind both the rigid prop
   * draw reader and soft-body cloth surface reader.
   */
  prepareClothExchange(
    request: IAutoMovieCompilerClothExchange.IRequest,
  ): IAutoMovieResult<IAutoMovieCompilerClothExchange.IReader, IAutoMovieCompilerFinding, null>;
}

export namespace IAutoMovieCompilerClothExchange {
  export interface IRequest {
    readonly subject?: string;
    readonly textile: {
      readonly model: IAutoMovieModel & {
        readonly dimensions?: {
          readonly width?: number;
          readonly length?: number;
          readonly arealMass?: number;
        };
      };
      readonly dimensions?: {
        readonly width: number;
        readonly length: number;
        readonly arealMass: number;
      };
      readonly placement: IAutoMovieRigidTransform;
      readonly grid?: { readonly columns: number; readonly rows: number };
      readonly pins?: "corners" | readonly number[];
    };
    readonly prop: {
      readonly subject?: string;
      readonly model: IAutoMovieModel;
      readonly placement: IAutoMovieRigidTransform;
      readonly velocity: IAutoMovieVector3;
    };
    readonly end: number;
  }

  export interface IReader {
    readonly interval: IAutoMovieMotionInterval;
    readonly prop: IAutoMovieCompilerEntityDraw.IReader;
    readCloth(
      filmSecond: number,
    ): IAutoMovieResult<IAutoMovieRenderSoftPropFrame, IAutoMovieCompilerFinding, null>;
  }
}
