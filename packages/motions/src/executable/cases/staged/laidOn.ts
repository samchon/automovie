import type { IAutoMovieFrameOffset } from "@automovie/interface";

import { facing } from "../../../internal/statement/facing";
import { shifted } from "../../../internal/statement/shifted";
import { onPart } from "../../../internal/statement/onPart";
import type { IAutoMovieMotionJoin } from "../../../primitives/act/IAutoMovieMotionJoin";
import { tilted } from "../../../internal/whole-body/tilted";

/**
 * A surface of one person flat on the skin of another one, as frames that agree: `a` is what comes
 * and `b` the place that it comes to.
 *
 * @param end The person who comes and the site, such as `["a", "rightPalm"]`.
 * @param on The other person and the site.
 */
export function laidOn([who, end]: laidOn.ISkin, [whom, site]: laidOn.ISkin, { shift, tilt = 40 }: laidOn.IPlace = {}): IAutoMovieMotionJoin {
  return { a: onPart(who, end), b: facing(shifted(onPart(whom, site), shift)), hold: tilted(tilt) };
}
export namespace laidOn {
  /** A person and a site of the skin. */
  export type ISkin = readonly [person: string, site: string];

  /** Where on the site, and how. */
  export interface IPlace {
    /** Metres in the axes of the site, whose `+Y` looks out of the skin. */
    readonly shift?: IAutoMovieFrameOffset.IShift;

    /** Degrees by which it may tilt. 40 when absent. */
    readonly tilt?: number;
  }
}
