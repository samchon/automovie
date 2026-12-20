import type {
  IAutoMovieBodyMeasure,
  IAutoMovieCompilerResult,
  IAutoMovieGarmentCut,
  IAutoMovieGarmentSection,
  IAutoMovieGarmentWearer,
  IAutoMovieHumanBodyMeasures,
  IAutoMovieHumanJointTable,
  IAutoMovieHumanPreparedSkin,
  IAutoMovieHumanSharedSkeleton,
  IAutoMovieModel,
  IAutoMovieModelQueries,
  IAutoMoviePhysicalProfile,
  IAutoMovieSoftBodySurface,
} from "@automovie/interface";

/** Rest products are independent of performance time and camera selection. */
export interface IAutoMovieCompilerModel extends IAutoMovieModelQueries {
  readonly human: IAutoMovieCompilerModel.IHuman;
  readonly garment: IAutoMovieCompilerModel.IGarment;
}

export declare namespace IAutoMovieCompilerModel {
  /** A neutral skeleton can serve many poses without preparing skin. */
  interface IHuman {
    dimensions(humanId: string): IAutoMovieCompilerResult<IAutoMovieHumanBodyMeasures>;
    measure(humanId: string): IAutoMovieCompilerResult<IAutoMovieBodyMeasure>;
    skeleton(humanId: string): IAutoMovieCompilerResult<IAutoMovieHumanSharedSkeleton>;
    joints(humanId: string): IAutoMovieCompilerResult<IAutoMovieHumanJointTable>;
    profile(humanId: string): IAutoMovieCompilerResult<IAutoMoviePhysicalProfile>;
    polygon(humanId: string): IAutoMovieCompilerResult<IAutoMovieModel>;
    skin(skinId: string): IAutoMovieCompilerResult<IAutoMovieHumanPreparedSkin>;
  }

  interface IGarment {
    /** The named dressing determines a unique wearer, including supplied models. */
    wearer(dressingId: string): IAutoMovieCompilerResult<Omit<IAutoMovieGarmentWearer, "accepts">>;
    section(dressingId: string, section: string): IAutoMovieCompilerResult<IAutoMovieGarmentSection>;
    /** Omit the wearer only for a cut independent of body measurements. */
    cut(garmentId: string, dressingId?: string): IAutoMovieCompilerResult<IAutoMovieGarmentCut>;
    /** Neutral fit, innermost first. Time-dependent drape belongs to motion. */
    dress(dressingId: string): IAutoMovieCompilerResult<readonly ILayer[]>;
  }

  interface ILayer {
    readonly id: string;
    readonly cut: IAutoMovieGarmentCut;
    readonly surface: IAutoMovieSoftBodySurface;
  }
}
