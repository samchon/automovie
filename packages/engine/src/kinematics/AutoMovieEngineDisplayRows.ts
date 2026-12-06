import type {
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import type { IDisplayRows } from "../internal/display-rows/IDisplayRows";
import { createDisplayRows } from "../internal/display-rows/createDisplayRows";
import { displayRowInstant } from "../internal/display-rows/displayRowInstant";
import { prepareSampleDisplayRows } from "../internal/display-rows/prepareSampleDisplayRows";
import { prepareWriteDisplayRows } from "../internal/display-rows/prepareWriteDisplayRows";

/**
 * A performer's displayed bones prepared once on the consumer's frame clock
 * and read by time, as USD Skel's `UsdSkelAnimation` time samples and
 * ozz-animation's `SamplingJob` with `LocalToModelJob` prepare a clip once and
 * read it per frame.
 *
 * Rows are instant-major: frame, then sample offset, then the root row and one
 * row per displayed part, each of 8 lanes `[tx, ty, tz, a, qx, qy, qz, qw]`.
 * The root row carries the performer's root frame with `a` its compression in
 * metres; a part row carries its model-space joint frame with `a` zero.
 */
export namespace AutoMovieEngineDisplayRows {
  /**
   * A performer's rows: the clock (rate in frames per second, start in film
   * seconds, frame count and per-frame sample offsets in frames), the
   * displayed parts in row order, and the packed values.
   */
  export type IRows = IDisplayRows;

  /**
   * Allocate zeroed rows for a clock and its displayed parts.
   *
   * @param clock The frame clock and displayed parts.
   * @returns The rows, every value zero.
   */
  export function create(clock: Omit<IRows, "values">): IRows {
    return createDisplayRows(clock);
  }

  /**
   * The film second of a prepared instant: `(frame + offsets[sample]) / rate +
   * start`.
   *
   * @param rows The rows' clock.
   * @param frame The frame.
   * @param sample The sample offset's index within the frame.
   * @returns The instant in film seconds.
   */
  export function instant(
    rows: Pick<IRows, "rate" | "start" | "offsets">,
    frame: number,
    sample: number,
  ): number {
    return displayRowInstant(rows, frame, sample);
  }

  /**
   * Prepare the writer of one instant's rows.
   *
   * Each displayed part's bone index is read once here; a write copies the
   * root frame, the compression and each part's resolved world frame as they
   * are, so the rows equal the live read bit for bit.
   *
   * @param rows The rows, written in place.
   * @returns The writer of an instant from its frame and sample, the root
   *   frame, the compression in metres and the bones resolved under an
   *   identity root by fixed bone index; it throws for a displayed part the
   *   bones do not resolve.
   */
  export function prepareWrite(
    rows: IRows,
  ): (
    frame: number,
    sample: number,
    root: IAutoMovieRigidTransform,
    compression: number,
    bones: IAutoMovieResolvedBones,
  ) => void {
    return prepareWriteDisplayRows(rows);
  }

  /**
   * Prepare the reader of the rows at any film second.
   *
   * A prepared instant copies its rows exactly. Seconds before the first or
   * after the last instant hold the end rows, as glTF holds a clip's end keys.
   * Between instants, translations and compression interpolate linearly and
   * rotations by normalized linear interpolation along the shorter arc, as
   * ozz-animation's sampling job does.
   *
   * @param rows The written rows, unchanged while the reader is in use.
   * @returns The reader that writes one instant's rows (the root row, then
   *   each part's) into `output`.
   */
  export function prepareSample(
    rows: IRows,
  ): (t: number, output: Float64Array) => void {
    return prepareSampleDisplayRows(rows);
  }
}
