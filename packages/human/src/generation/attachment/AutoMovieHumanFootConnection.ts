import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanFootConnection,
  IAutoMovieHumanFootSource,
} from "@automovie/interface";

import { humanFootConnectionAnkle } from "../../internal/foot/foot-connection/humanFootConnectionAnkle";
import { humanFootConnectionChord } from "../../internal/foot/foot-connection/humanFootConnectionChord";

/**
 * Local contacts evaluated on the same generating source, through either its
 * complete capability or its explicitly retained regional authority. A regional
 * contact does not claim that the proximal parent has already completed.
 */
export namespace AutoMovieHumanFootConnection {
  /**
   * Cut a fixed vertical parent chart at the real across location; implicit
   * differentiation retains its full native shape.
   */
  export function chord(
    owner: IAutoMovieHumanFootSource.ISource,
    station: number,
    across: number,
    slope: number | undefined = undefined,
  ): IAutoMovieHumanFootConnection.IChord {
    return humanFootConnectionChord(owner, station, across, slope);
  }

  /**
   * Intersect the actual ankle section with the foot sagittal plane through its
   * original centre.
   */
  export function ankle(
    owner: IAutoMovieHumanFootSource.ISource,
    station: number,
    along: AutoMovieVector3Tuple,
  ): IAutoMovieHumanFootConnection.IAnkle {
    return humanFootConnectionAnkle(owner, station, along);
  }
}
