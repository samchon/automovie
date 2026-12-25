import type { IAutoMovieVector3 } from "@automovie/interface";

/** The middle of one string, straight from station to station. */
export interface INetLine {
  readonly closed: boolean;
  readonly stations: readonly INetLine.IStation[];

  /** The surface's normal along each straight length. */
  readonly normals: readonly IAutoMovieVector3[];
}
export namespace INetLine {
  export interface IStation {
    readonly point: IAutoMovieVector3;

    /** How far the string stands before the surface here, metres. */
    readonly offset: number;
  }
}
