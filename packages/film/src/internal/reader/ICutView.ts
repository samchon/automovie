import type { IAutoMovieVector3 } from "@automovie/interface";

/** What one side of a cut shows of the subjects of its shot. */
export interface ICutView {
  /** Null where the camera has no place. */
  readonly camera: IAutoMovieVector3 | null;
  /** Greatest distance that counts as none, in metres. */
  readonly tolerance: number;
  /** Every declared subject, null for one that is not whole in front of the camera. */
  readonly subjects: ReadonlyMap<string, ICutView.ISubject | null>;
}

export namespace ICutView {
  /** One subject in the world, and its extent in shares of the picture. */
  export interface ISubject {
    readonly centre: IAutoMovieVector3;
    readonly left: number;
    readonly right: number;
    readonly height: number;
  }
}
