import type {
  IAutoMovieClip,
  IAutoMovieClipFit,
  IAutoMovieClipMap,
  IAutoMovieInstantNamed,
  IAutoMovieQuaternion,
  IAutoMovieResolvedRig,
  IAutoMovieStagingResult,
  IAutoMovieTolerance,
  IAutoMovieTransform,
} from "@automovie/interface";

import { fitClip } from "../internal/clip-fitting/fitClip";

/** Turn a recorded movement into statements for a rig. */
export namespace AutoMovieKinematicsClipFitting {
  /** What is asked. */
  export interface IProps {
    /** The recording. Its times are seconds. */
    readonly clip: IAutoMovieClip;

    /** The links of the recorded body, a parent before its children. */
    readonly links: readonly ILink[];

    /** The rig that shall move so. */
    readonly rig: IAutoMovieResolvedRig;

    /** Id of its body in the staging. */
    readonly body: string;

    /** The moment of the staging that is second 0 of the recording. */
    readonly from: IAutoMovieInstantNamed;

    /** What stands for what. */
    readonly map: IAutoMovieClipMap;

    /**
     * Additional recording seconds to transfer from the source and keep as keys.
     * The transfer reads both limits at an existing cut. A native carrier
     * already supplies its original law throughout its domain.
     */
    readonly instants?: readonly number[];

    /** Greatest errors of the keys against the recording. */
    readonly tolerance: IAutoMovieTolerance;
  }

  /** One link of the recorded body. */
  export interface ILink {
    /** Id of its node in the recording. */
    readonly id: string;

    /** Id of the link that carries it, or `null`. */
    readonly parent: string | null;

    /** Its place at rest in its parent, metres. */
    readonly rest: IAutoMovieTransform;

    /** Its attitude in its parent in the compared pose. Absent, that at rest. */
    readonly compare?: IAutoMovieQuaternion;
  }

  /**
   * Fit a recording to a rig without solving a pose.
   *
   * Attitudes are carried over in the world and not joint by joint, so chains with
   * other numbers of links and links without a partner need no rule. Lengths are
   * scaled by the chains that bear the body. What touched in the recording becomes
   * a relation, whose place is the mean of the touch and whose correction the
   * compilation finds. So a rig of another build does not slide.
   *
   * The answer is ordinary statements: a base of the joints with the fewest keys that
   * stay within the tolerance, a way of the root and the relations. An author can read, change and mix them with others,
   * and nothing of the recording is needed later.
   *
   * The fit bounds the difference between the recording and the cubics through the samples by
   * how fast both can change. A solved pose can reveal a better fit. Only a lower bound on the
   * unavoidable error can justify discounting it between samples. Each link inherits the
   * angular reach of the joints above. The widest turn leaves its own axis unchanged, so
   * the remaining turns alone limit the tilt of that axis. The fit
   * charges the remaining difference against half the tolerance and leaves the rest for key
   * removal. A missing lower bound or exhausted refinement keeps both keys and gives an
   * `undecided` warning. At each of `instants` the keys still take the transferred recording.
   *
   * It always has an answer. An entry that names what does not exist, or moves a link that
   * another one moves, is left out with an error, and so is a damaged key or track. A
   * scale that no touch tells is the ratio of both sizes, with a warning. What no entry
   * names is reported as left out.
   * The cost grows with the seconds of the recording that carry news times the links.
   */
  export function fit(
    props: IProps,
  ): IAutoMovieStagingResult<IAutoMovieClipFit, IAutoMovieClipFit> {
    return fitClip(props);
  }
}
