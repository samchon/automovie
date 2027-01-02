import { CANE_REFERENCE } from "./CANE_REFERENCE";
import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeCane } from "../../../../templates/props/AutoMovieArchetypeCane";
import { MEASURE } from "../authored-measures/MEASURE";
import { publishedSize } from "../authored-measures/publishedSize";
import { CANE_BANDS } from "../mobility-aid-geometry/CANE_BANDS";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { ownSizes } from "../object-parts/ownSizes";
import { rodPiece } from "../object-parts/rodPiece";
import { dressPieces } from "../stage-prop-parts/dressPieces";
import { AID_DRESSES } from "./AID_DRESSES";
import { TUBE_BORE } from "./TUBE_BORE";
import { aidHandle } from "./aidHandle";
import { declareTubularAid } from "./declareTubularAid";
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
  params: AutoMovieArchetypeCane.IPartParams = {},
): IAutoMoviePartAssembly {
  const reference: typeof AutoMovieArchetypeCane.REFERENCE = CANE_REFERENCE;
  const { size, kg } = ownSizes(
    {
      ...reference,
      height: publishedSize(CANE_BANDS.height),
      diameter: publishedSize(CANE_BANDS.diameter),
    },
    params,
    [params.tubeWall, params.handle],
  );
  const { height } = size;
  const tube: Measure = times(0.5, size.diameter);
  // The shaft retains its original socket when the handle is replaced.
  const bar: Measure = less(height, params.handle === undefined
    ? times(0.5, size.handleDiameter)
    : times(0.5, reference.handleDiameter));
  const foot = rubberFoot(tube, [0, 0, 0]);
  const held = aidHandle(params.handle, [0, bar, times(-1, tube)], size);
  const tubeWall: Measure = params.tubeWall ?? WALL;
  return declareTubularAid("cane", {
    height,
    footHeight: foot.height,
    diameter: size.diameter,
    tubeWall,
    socketHeight: bar,
    ...held.bindings,
  }, [
    TUBE_BORE,
    {
      terms: { socketHeight: 1, footHeight: -1 },
      minimum: 0,
      open: "minimum",
      reason: "The handle socket stands above the lip of the rubber foot.",
    },
    ...(params.handle === undefined ? [{
      terms: { height: 1, handleDiameter: -1, footHeight: -1 },
      minimum: 0,
      open: "minimum" as const,
      reason: "The stock grip clears the foot.",
    }, {
      terms: { handleLength: 1, diameter: -1 },
      minimum: 0,
      open: "minimum" as const,
      reason: "The stock handle projects beyond the shaft.",
    }] : []),
  ], {
    kg,
    pieces: dressPieces(
      {
        foot: foot.piece,
        shaft: rodPiece(tube, less(bar, foot.seat), {
          matter: "aluminium",
          bore: less(tube, tubeWall),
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
