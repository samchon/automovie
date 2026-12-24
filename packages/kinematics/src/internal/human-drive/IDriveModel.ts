import type {
  IAutoMovieRigidTransform as Frame,
  IAutoMovieCompilerFinding,
  IAutoMovieModelProducts,
  IAutoMovieModelReader,
} from "@automovie/interface";

export interface IDriveModel extends Pick<
  IAutoMovieModelProducts,
  "joints" | "affordances"
> {
  readonly solids: IAutoMovieModelProducts["solids"] | null;
  validate(
    state: IAutoMovieModelReader.IState,
  ): readonly IAutoMovieCompilerFinding[];
  site(
    id: string,
    state: IAutoMovieModelReader.IState,
    root: Frame,
  ): Frame | undefined;
  frames(ids: readonly string[], state: IAutoMovieModelReader.IState, root: Frame):
    { frames: readonly Frame[]; state: IAutoMovieModelReader.IState } | undefined;
}
