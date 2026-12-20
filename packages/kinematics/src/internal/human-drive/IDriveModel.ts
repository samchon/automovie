import type {
  IAutoMovieCompilerFinding,
  IAutoMovieModelProducts,
  IAutoMovieModelReader,
  IAutoMovieRigidTransform as Frame,
} from "@automovie/interface";

export interface IDriveModel extends Pick<IAutoMovieModelProducts, "joints" | "affordances"> {
  readonly solids: IAutoMovieModelProducts["solids"] | null;
  validate(state: IAutoMovieModelReader.IState): readonly IAutoMovieCompilerFinding[];
  site(id: string, state: IAutoMovieModelReader.IState, root: Frame): Frame | undefined;
}
