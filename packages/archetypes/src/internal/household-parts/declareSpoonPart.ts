import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeSpoon } from "../../models/props/household/AutoMovieArchetypeSpoon";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { ROUND_DRESSES } from "../detail-forms/ROUND_DRESSES";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { ownSizes } from "../object-parts/ownSizes";
import { painted } from "../object-parts/painted";
import { dressPieces } from "../stage-prop-parts/dressPieces";
import { buttHandle } from "../tool-parts/buttHandle";
import { cutleryBowl } from "./cutleryBowl";

/** Estimated sheet of the bowl, metres, and its depth as a share of its span. */
const BOWL = { sheet: 0.002, depth: 0.2 } as const;

/** A steel spoon on its butt, whose hollow bowl opens toward `+Z` at the upper end. */
export function declareSpoonPart(
  params: AutoMovieArchetypeSpoon.IPartParams,
  reference: typeof AutoMovieArchetypeSpoon.REFERENCE,
): IAutoMoviePartAssembly {
  const { size, kg } = ownSizes(reference, params, [params.bowlDepth, params.sheet, params.handle]);
  const radius: IObjectPart.Measure = scaled<string>(0.5, size.bowl);
  const bowl = cutleryBowl(difference<string>(size.length, radius), {
    radius,
    depth: params.bowlDepth ?? scaled<string>(BOWL.depth, size.bowl),
    sheet: params.sheet ?? BOWL.sheet,
  });
  const handle = buttHandle(params.handle, {
    end: difference<string>(size.length, size.bowl),
    radius: scaled<string>(0.5, size.gripDiameter),
    matter: "steel",
    ...(params.gripLength !== undefined ? { gripLength: params.gripLength } : {}),
  });
  return declareObjectPart({
    kg,
    pieces: dressPieces(
      {
        ...painted({ bowl: bowl.piece }, params.colors?.bowl),
        ...painted(handle.pieces, params.colors?.handle),
      },
      [[/^handle$/, ROUND_DRESSES.contouredGrip]],
    ),
    components: handle.components,
    sites: { face: bowl.face, ...handle.sites },
  });
}
