import { AutoMovieGeometryRefusalOperations } from "@automovie/geometry";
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
   * compilation finds. So a rig of another build does not slide, and nothing of the
   * recorded movement is lost beyond the reported errors.
   *
   * The answer is ordinary statements: a base of the joints with the fewest keys that
   * stay within the tolerance, a way of the root and the relations. An author can read, change and mix them with others, and nothing of
   * the recording is needed later.
   *
   * It refuses a map that names what does not exist, a link that two entries move
   * and a scale that no touch tells. What no entry names is reported as left out.
   * The cost grows with the seconds of the recording that carry news times the links.
   */
  export function fit(props: IProps): IAutoMovieStagingResult<IAutoMovieClipFit> {
    // @todo Read the recording, find its touches, lay its attitudes over those of
    // the rig and keep the fewest keys. Recorded movements for any body need it, and
    // a base that was made for another build.
    return AutoMovieGeometryRefusalOperations.unwritten("AutoMovieKinematicsClipFitting.fit", props);
  }
}
