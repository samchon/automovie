import type { IAutoMovieOrientedPlane } from "@automovie/interface";

import type { IAutoMovieViewAxis } from "../../geometry/loft/IAutoMovieViewAxis";
import { planeOfSection } from "./planeOfSection";

/** Read an axis that is kept in millimetres as the section plane at a station in metres. */
export function readSectionFrame(
  axis: IAutoMovieViewAxis.IAxis,
  station: number,
): IAutoMovieOrientedPlane {
  return planeOfSection(axis.at(1000 * station));
}
