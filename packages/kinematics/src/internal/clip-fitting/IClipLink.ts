import type {
  IAutoMovieQuaternion,
  IAutoMovieTrack,
  IAutoMovieTransform,
} from "@automovie/interface";

/** One link of the recorded body with the tracks that move it. */
export interface IClipLink {
  /** Id of its node. */
  readonly id: string;

  /** Number of its parent, -1 for the root. */
  readonly parent: number;

  /** Whether the map reads it or a link below it. */
  readonly used: boolean;

  /** Its place at rest in its parent. */
  readonly rest: IAutoMovieTransform;

  /** Its attitude in its parent in the compared pose. */
  readonly compare: IAutoMovieQuaternion;

  /** Track of its translation, or `null`. */
  readonly translation: IAutoMovieTrack | null;

  /** Track of its rotation, or `null`. */
  readonly rotation: IAutoMovieTrack | null;

  /** Track of its scale, or `null`. */
  readonly scale: IAutoMovieTrack | null;
}
