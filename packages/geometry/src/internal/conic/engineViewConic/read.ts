import type { IAutoMovieConicArc } from "../../../geometry/curve/IAutoMovieConicArc";
import type { IAutoMovieViewConic } from "../../../geometry/loft/IAutoMovieViewConic";
import { locate as arcLocate } from "../engineConicArc/locate";
import { orient } from "../engineConicArcField/orient";
import { NUMBER } from "../engineConicFieldJet/NUMBER";
import { locate as hermiteLocate } from "../engineConicHermite/locate";
import type { Selection } from "./Selection";
import { selectPiece } from "./selectPiece";
import { logBinary64 } from "../../binary64/binary64Operations";

/** Locate a periodic polar query's quarter and source piece. */
export function read(
  curve: IAutoMovieViewConic.ICurve,
  phi: number,
): IAutoMovieViewConic.IRay | null {
  const selected: Selection | null = selectPiece(curve, phi);
  if (selected === null) return null;
  const { q, local, toEnd, arc, kind }: Selection = selected;
  let ray: IAutoMovieConicArc.IRay | null;
  if (kind === "start") {
    ray = hermiteLocate(arc.start!, local);
  } else if (kind === "end") {
    const selected: IAutoMovieConicArc.IRay | null =
      hermiteLocate(arc.end!, toEnd);
    ray =
      selected === null
        ? null
        : {
            ...selected,
            ...orient(
              NUMBER,
              selected,
              true,
            ),
            radial: [
              selected.radial[0],
              -selected.radial[1],
              selected.radial[2],
            ],
            reverse: true,
          };
  } else
    ray = arcLocate(
      arc.extents[0],
      arc.extents[1],
      arc.shoulder,
      local,
    );
  if (ray === null) return null;

  if (local === 0)
    ray = {
      ...ray,
      radial: [arc.extents[0], 0, arc.guides[0]],
      logCurvature: logBinary64(arc.curvatures[0]),
    };
  return {
    ...ray,
    quarter: q,
    kind,
    angle: local,
    distance: ray.reverse ? toEnd : local,
  };
}
