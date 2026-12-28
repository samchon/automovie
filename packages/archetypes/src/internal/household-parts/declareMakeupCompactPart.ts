import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeMakeupItem } from "../../models/props/household/AutoMovieArchetypeMakeupItem";
import { CLAMSHELL_BUILD } from "../compact-mirror/CLAMSHELL_BUILD";
import { COMPACT_MIRROR_COLORS } from "../compact-mirror/COMPACT_MIRROR_COLORS";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { ownSizes } from "../object-parts/ownSizes";
import { clamshellPieces } from "./clamshellPieces";

/** A shut powder compact on its base, a mirror inside its lid. */
export function declareMakeupCompactPart(
  params: AutoMovieArchetypeMakeupItem.ICompactPartParams,
  reference: AutoMovieArchetypeMakeupItem.IReference["compactMirror"],
): IAutoMoviePartAssembly {
  const { size, kg } = ownSizes(reference, params, [params.build]);
  const { pieces, hinge, sites } = clamshellPieces(
    size,
    { ...CLAMSHELL_BUILD, ...params.build },
    "lid",
    { ...COMPACT_MIRROR_COLORS.clamshellCompact, ...params.colors },
  );
  return declareObjectPart({
    kg,
    pieces,
    moves: { lid: hinge },
    sites: {
      grip: sites.grip,
      mirrorFace: sites.face,
      lidTab: sites.tab,
      pan: sites.pan,
    },
  });
}
