
import { ray } from "../engineConicHermiteField/ray";
import type { Located } from "./Located";
import { locateReading } from "./locateReading";
import type { IAutoMovieConicArc } from "../../../geometry/curve/IAutoMovieConicArc";
import type { IAutoMovieConicHermite } from "../../../geometry/curve/IAutoMovieConicHermite";

/** Locate a G2 ray once, keeping exact endpoint identities. */
export function locate(
  patch: IAutoMovieConicHermite.IPatch,
  angle: number,
): IAutoMovieConicArc.IRay | null {
  const selected: Located | null = locateReading(patch, angle);
  return selected === null
    ? null
    : ray(patch, selected.reading, selected.clock, selected.position);
}
