import type { IAutoMovieCompiledModelCavity } from "./IAutoMovieCompiledModelCavity";

/** The contents of the posed cavity. What does not fit or pass is told beside the room. */
export interface IAutoMovieModelCavitySample {
  readonly type: "cavity";
  readonly room: IAutoMovieCompiledModelCavity.IRoom;
}
