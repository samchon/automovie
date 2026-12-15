import type {
  IAutoMovieHumanHeadTapeSource,
  IAutoMovieViewPart,
} from "@automovie/interface";

import { humanHeadTapeSourceAt } from "../../../internal/head/head-tape-source/humanHeadTapeSourceAt";
import { humanHeadTapeSourceMeasure } from "../../../internal/head/head-tape-source/humanHeadTapeSourceMeasure";
import { humanHeadTapeSourceOf } from "../../../internal/head/head-tape-source/humanHeadTapeSourceOf";
import { humanHeadTapeSourcePlane } from "../../../internal/head/head-tape-source/humanHeadTapeSourcePlane";

/**
 * Actual oblique head-tape paths on the original native generating field.
 *
 * The authored upright frame uses +X anterior, +Y superior and +Z left. A
 * permitted plane is Y=a+bX, b>=0: front higher, without side tilt. This owner
 * measures a specified regular plane; anatomical path search and public-input
 * closure belong to HeadTape, not to a horizontal proxy.
 */
export namespace AutoMovieHumanHeadTapeSource {
  /**
   * Admit the actual complete original field once, without lofting.
   */
  export function of(
    part: IAutoMovieViewPart,
  ): IAutoMovieHumanHeadTapeSource.IReader {
    return humanHeadTapeSourceOf(part);
  }

  /**
   * Construct a plane from actual anterior/posterior original points.
   */
  export function plane(
    reader: IAutoMovieHumanHeadTapeSource.IReader,
    front: number,
    back: number,
  ): IAutoMovieHumanHeadTapeSource.IPlane {
    return humanHeadTapeSourcePlane(reader, front, back);
  }

  /**
   * Read the actual regular path and its analytic implicit tangent.
   */
  export function at(
    reader: IAutoMovieHumanHeadTapeSource.IReader,
    plane: IAutoMovieHumanHeadTapeSource.IPlane,
    phase: number,
  ): IAutoMovieHumanHeadTapeSource.IReading {
    return humanHeadTapeSourceAt(reader, plane, phase);
  }

  /**
   * Integrate the actual source spans with the shared engine rule.
   */
  export function measure(
    reader: IAutoMovieHumanHeadTapeSource.IReader,
    plane: IAutoMovieHumanHeadTapeSource.IPlane,
    subdivisions: number | undefined = undefined,
  ): IAutoMovieHumanHeadTapeSource.MeasureResult {
    return humanHeadTapeSourceMeasure(reader, plane, subdivisions);
  }
}
