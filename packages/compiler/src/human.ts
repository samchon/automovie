import type {
  IAutoMovieBodyMeasure,
  IAutoMovieCompilerResult,
  IAutoMovieGarmentCut,
  IAutoMovieGarmentSection,
  IAutoMovieHumanBodyMeasures,
  IAutoMovieHumanJointTable,
  IAutoMovieHumanPreparedSkin,
  IAutoMovieHumanSharedSkeleton,
  IAutoMovieModel,
  IAutoMoviePhysicalProfile,
} from "@automovie/interface";

import type { AutoMovieCompiler } from "./index";

/** Independent neutral-body, display and garment reads. */
export declare namespace AutoMovieCompilerHuman {
  function from(source: AutoMovieCompiler.IEntry | AutoMovieCompiler.IPin): IQueries;

  interface IQueries {
    dimensions(humanId: string): IAutoMovieCompilerResult<IAutoMovieHumanBodyMeasures>;
    measure(humanId: string): IAutoMovieCompilerResult<IAutoMovieBodyMeasure>;
    skeleton(humanId: string): IAutoMovieCompilerResult<IAutoMovieHumanSharedSkeleton>;
    joints(humanId: string): IAutoMovieCompilerResult<IAutoMovieHumanJointTable>;
    profile(humanId: string): IAutoMovieCompilerResult<IAutoMoviePhysicalProfile>;
    polygon(humanId: string): IAutoMovieCompilerResult<IAutoMovieModel>;
    skin(skinId: string): IAutoMovieCompilerResult<IAutoMovieHumanPreparedSkin>;
    section(humanId: string, section: string): IAutoMovieCompilerResult<IAutoMovieGarmentSection>;
    /** Omit the wearer only for a cut independent of body measurements. */
    cut(garmentId: string, humanId?: string): IAutoMovieCompilerResult<IAutoMovieGarmentCut>;
  }
}
