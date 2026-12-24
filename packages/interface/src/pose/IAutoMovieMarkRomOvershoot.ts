import type { IAutoMovieVector3 } from "../geometry/primitive/IAutoMovieVector3";

/**
 * Joint diagnostics to be drawn as marks. The input is neither kept nor
 * changed, and empty input yields no marks. No package draws them at present.
 */
export namespace IAutoMovieMarkRomOvershoot {
  /**
   * Turn joints' range-of-motion overshoot at one instant into flagged
   * inspection marks at the joints that exceed their range.
   *
   * Each entry is a joint's path, its world position in metres and its
   * overshoot in degrees, as
   * `AutoMovieGeometryJointRomOperations.prepareJointRomOvershoot` measures it. A joint
   * with a positive overshoot, or an unmeasurable one (`Infinity`), becomes one
   * flagged point of kind `rom`, label `range overshoot`, colour olive drab
   * `556b2f`, at path `<path>/rom`; a joint within its range draws nothing. The
   * mark is in world metres and unanchored.
   *
   * It throws for an overshoot that is negative.
   */
  export type IEntries = readonly IEntriesItem[];

  /** One element of `IEntries`. */
  export interface IEntriesItem {
    /** Joint path prefix; /rom is appended to identify its inspection mark. */
    path: string;
    /** World joint position in metres. */
    at: IAutoMovieVector3;
    /**
     * ROM excess in degrees, nonnegative or positive Infinity for unmeasurable
     * ROM. Zero draws nothing; negative values throw.
     *
     * @minimum 0
     */
    overshoot: number;
  }
}
