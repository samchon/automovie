import type { IAutoMovieCompiledModelCavity } from "./IAutoMovieCompiledModelCavity";

/** The admitted contents of the posed cavity. */
export interface IAutoMovieModelCavitySample {
  readonly type: "cavity";
  readonly room: IAutoMovieCompiledModelCavity.IRoom;
}
