import type {
  IAutoMovieModel,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

export interface IClothExchangeRequest {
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
