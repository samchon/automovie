import type { IAutoMovieQuaternion } from "../geometry/primitive/IAutoMovieQuaternion";
import type { IAutoMovieVector3 } from "../geometry/primitive/IAutoMovieVector3";

/**
 * One leaf occurrence retaining its complete generated TRS fields.
 *
 * The CPU record retains translation, quaternion rotation and per-axis scale
 * without reducing orientation to yaw or scale to one number. The viewer
 * composes them into instance matrices whose Float32 storage can round binary64
 * inputs. The stock blade is folded along its midrib, and its local Z scale is
 * how far its edges rise above the midrib.
 */
export interface IAutoMoviePlantingLeaf {
  /** Stable leaf identity within the derived structure. */
  id: string;

  /** Id of the branch bearing this leaf. */
  branch: string;

  /**
   * Recipe-frame position of the blade's middle; its base lies half its length
   * back along its `+y`.
   */
  translation: IAutoMovieVector3;

  /**
   * Unit quaternion in glTF `(x, y, z, w)` order. The blade's `+y` runs from base
   * to tip. With an `attachment`, its `+z` is the upper face, which looks toward
   * the twig's tip.
   */
  rotation: IAutoMovieQuaternion;

  /** Per-axis scale of the prototype leaf; each strictly positive. */
  scale: IAutoMovieVector3;
}
