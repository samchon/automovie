import type { AutoMovieBodySide, IAutoMovieStagingStatement } from "@automovie/interface";

import { AXES } from "./AXES";
import { bodySeen } from "./bodySeen";

/** What is seen of a leg of the person `a` at a moment. */
export namespace legSeen {
  /** The knee is bent by degrees between two bounds. */
  export function bent(side: AutoMovieBodySide, moment: string, least: number, most: number): IAutoMovieStagingStatement {
    return bodySeen.bent(`${side}LowerLeg`, moment, least, most);
  }

  /** The line from hip to knee is level within some degrees. */
  export function levelThigh(side: AutoMovieBodySide, moment: string, within: number = 15): IAutoMovieStagingStatement {
    return bodySeen.leans(`${side}UpperLeg`, `${side}LowerLeg`, AXES.up, moment, { least: 90 - within, most: 90 + within });
  }
}
