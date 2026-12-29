import { AutoMovieFilmPresentation } from "@automovie/film";
import type {
  AutoMovieFilmFindingKind,
  IAutoMovieCompilerFinding,
  IAutoMovieFilmView,
  IAutoMoviePlayback,
  IAutoMovieResult,
} from "@automovie/interface";
import { AutoMovieKinematicsStagedNaming } from "@automovie/kinematics";

/** Tell what a finished film or a staged sample shows, without a compiler session. */
export namespace AutoMovieCompilerPresentation {
  export type IPlaceProps = AutoMovieFilmPresentation.IPlaceProps;
  export type IPlacement = AutoMovieFilmPresentation.IPlacement;
  export type IGap = AutoMovieFilmPresentation.IGap;
  export type IEntryProps = AutoMovieFilmPresentation.IEntryProps;
  export type IBody = AutoMovieKinematicsStagedNaming.IBody;

  /**
   * Find the decoded frames and the entry of the edit at a second or an interval of a
   * published film.
   *
   * @returns A `presentation` finding when the request lies outside the film.
   */
  export function place(
    props: IPlaceProps,
  ): IAutoMovieResult<IPlacement, IAutoMovieCompilerFinding<AutoMovieFilmFindingKind>, null> {
    return AutoMovieFilmPresentation.place(props);
  }

  /**
   * List where a playback left out frames of its film.
   *
   * @param frames The frames in the order they were shown.
   * @param frameRate Frames of the film in a second.
   */
  export function gaps(
    frames: readonly Pick<IAutoMoviePlayback.IFrame, "mediaTime">[],
    frameRate: number,
  ): IGap[] {
    return AutoMovieFilmPresentation.gaps(frames, frameRate);
  }

  /** Read the bodies of a play as the picture at a limit shows them, or the play alone. */
  export function entry(
    props: IEntryProps,
  ): IAutoMovieResult<IAutoMovieFilmView.IStaged, IAutoMovieCompilerFinding<AutoMovieFilmFindingKind>, null> {
    return AutoMovieFilmPresentation.entry(props);
  }

  /**
   * State every body of a staged sample by the names of its rig.
   *
   * @returns Each body by its id, or `null` where it does not exist at the second.
   */
  export function bodies(
    staged: IAutoMovieFilmView.IStaged,
  ): Readonly<Record<string, IBody | null>> {
    return AutoMovieKinematicsStagedNaming.bodies(staged);
  }
}
