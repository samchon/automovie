import type { IAutoMovieConicArc, IAutoMovieViewConic } from "@automovie/interface";
import { AutoMovieEngineConicArc } from "../../../geometry/AutoMovieEngineConicArc";
import { AutoMovieEngineConicArcField } from "../../../geometry/AutoMovieEngineConicArcField";
import { AutoMovieEngineConicFieldJet } from "../../../geometry/AutoMovieEngineConicFieldJet";
import { AutoMovieEngineConicHermite } from "../../../geometry/AutoMovieEngineConicHermite";

import type { Selection } from "./Selection";
import { selection } from "./types/selection";

/** Locate a periodic polar query's quarter and source piece. */
export function read(
  curve: IAutoMovieViewConic.ICurve,
  phi: number,
): IAutoMovieViewConic.IRay | null {
  const selected: Selection | null = selection(curve, phi);
  if (selected === null) return null;
  const { q, local, toEnd, arc, kind }: Selection = selected;
  let ray: IAutoMovieConicArc.IRay | null;
  if (kind === "start") {
    ray = AutoMovieEngineConicHermite.locate(arc.start!, local);
  } else if (kind === "end") {
    const selected: IAutoMovieConicArc.IRay | null =
      AutoMovieEngineConicHermite.locate(arc.end!, toEnd);
    ray =
      selected === null
        ? null
        : {
            ...selected,
            ...AutoMovieEngineConicArcField.orient(
              AutoMovieEngineConicFieldJet.NUMBER,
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
    ray = AutoMovieEngineConicArc.locate(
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
      logCurvature: Math.log(arc.curvatures[0]),
    };
  return {
    ...ray,
    quarter: q,
    kind,
    angle: local,
    distance: ray.reverse ? toEnd : local,
  };
}
