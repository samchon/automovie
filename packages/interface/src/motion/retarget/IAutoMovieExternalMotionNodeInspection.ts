import type { IAutoMovieTransform } from "../../geometry/primitive/IAutoMovieTransform";

/** One node of a motion source with the local rest basis read from its bytes. */
export interface IAutoMovieExternalMotionNodeInspection {
  /** `node_{index}`, the id that the tracks and the map of a clip cite. */
  id: string;

  /** Zero-based node index in the file. */
  index: number;

  /**
   * Declared name when non-empty, otherwise `null`.
   *
   * @minLength 1
   */
  name: string | null;

  /** Id of the node listing this one as a child, or `null` for a root. */
  parent: string | null;

  /**
   * Rest in the parent, in metres, right-handed and Y-up. What the file leaves out
   * or states wrongly rests at zero translation, no turn and unit scale, and a
   * finding of the reading names the latter.
   */
  transform: IAutoMovieTransform;
}
