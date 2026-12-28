import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeCane } from "../../models/props/equipment/AutoMovieArchetypeCane";
import { MEASURE } from "../authored-measures/MEASURE";
import { publishedSize } from "../authored-measures/publishedSize";
import { CANE_BANDS } from "../mobility-aid-geometry/CANE_BANDS";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { bodyGrip } from "../object-parts/bodyGrip";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { fitHandle } from "../object-parts/fitHandle";
import { ownSizes } from "../object-parts/ownSizes";
import { rodPiece } from "../object-parts/rodPiece";
import { dressPieces } from "../stage-prop-parts/dressPieces";
import { AID_DRESSES } from "./AID_DRESSES";
import { rubberFoot } from "./rubberFoot";

type Measure = IObjectPart.Measure;

const { plus, less, times } = MEASURE;

/**
 * Wall of the shaft, metres. With it the reference cane has its reference mass. It stands for
 * the two tubes that slide in each other.
 */
const WALL: number = 0.0023;

/** An offset walking cane that stands on its rubber foot, its handle toward `+Z`. */
export function declareCanePart(
  params: AutoMovieArchetypeCane.IPartParams,
  reference: typeof AutoMovieArchetypeCane.REFERENCE,
): IAutoMoviePartAssembly {
  const { size, kg } = ownSizes(
    {
      ...reference,
      height: publishedSize(CANE_BANDS.height),
      diameter: publishedSize(CANE_BANDS.diameter),
    },
    params,
    [params.tubeWall, params.handle],
  );
  const { height, handleLength } = size;
  const tube: Measure = times(0.5, size.diameter);
  const palm: Measure = times(0.5, size.handleDiameter);
  const bar: Measure = less(height, palm);
  const foot = rubberFoot(tube, [0, 0, 0]);
  // The handle's rear end is flush with the shaft's back.
  const middle: IObjectPart.Point = [0, bar, less(times(0.5, handleLength), tube)];
  const held = fitHandle(
    params.handle,
    { at: [0, bar, times(-1, tube)], turn: OBJECT_TURNS.Y_TO_POS_Z },
    {
      pieces: {
        handle: rodPiece(palm, handleLength, {
          matter: "plastic",
          at: middle,
          turn: OBJECT_TURNS.Y_TO_POS_Z,
        }),
      },
      sites: { grip: bodyGrip(middle, "z+y", handleLength, palm, { matter: "plastic" }) },
    },
  );
  return declareObjectPart({
    kg,
    pieces: dressPieces(
      {
        foot: foot.piece,
        shaft: rodPiece(tube, less(bar, foot.seat), {
          matter: "aluminium",
          bore: less(tube, params.tubeWall ?? WALL),
          at: [0, times(0.5, plus(foot.seat, bar)), 0],
        }),
        ...held.pieces,
      },
      AID_DRESSES,
    ),
    components: held.components,
    sites: { tip: foot.contact, ...held.sites },
  });
}
