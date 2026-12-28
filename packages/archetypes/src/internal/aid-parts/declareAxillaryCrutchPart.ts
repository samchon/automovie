import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeAxillaryCrutch } from "../../models/props/equipment/AutoMovieArchetypeAxillaryCrutch";
import { MEASURE } from "../authored-measures/MEASURE";
import { publishedSize } from "../authored-measures/publishedSize";
import { AXILLARY_CRUTCH_BANDS } from "../handheld-accessories/AXILLARY_CRUTCH_BANDS";
import { AXILLARY_CRUTCH_DRESS } from "../handheld-accessories/AXILLARY_CRUTCH_DRESS";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { ballPiece } from "../object-parts/ballPiece";
import { bodyGrip } from "../object-parts/bodyGrip";
import { boxPiece } from "../object-parts/boxPiece";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { ownSizes } from "../object-parts/ownSizes";
import { rodBetween } from "../object-parts/rodBetween";
import { rodPiece } from "../object-parts/rodPiece";
import { dressPieces } from "../stage-prop-parts/dressPieces";
import { AID_DRESSES } from "./AID_DRESSES";
import { rubberFoot } from "./rubberFoot";

type Measure = IObjectPart.Measure;

const { plus, less, times } = MEASURE;

/** Wall of the tubes, metres. With it the reference crutch has its reference mass. */
const WALL: number = 0.0025;

/**
 * An underarm crutch that stands on its rubber foot. Its shaft forks to two rails before and
 * behind the hand, which carry the handgrip between them and the pad on top.
 */
export function declareAxillaryCrutchPart(
  params: AutoMovieArchetypeAxillaryCrutch.IPartParams,
  reference: typeof AutoMovieArchetypeAxillaryCrutch.REFERENCE,
): IAutoMoviePartAssembly {
  const { size, kg } = ownSizes(
    {
      ...reference,
      gripDiameter: reference.diameter,
      length: publishedSize(AXILLARY_CRUTCH_BANDS.length),
    },
    // The handgrip is as thick as the shaft where its author states nothing else.
    { ...params, gripDiameter: params.gripDiameter ?? params.diameter },
    [params.tubeWall],
  );
  const { length, diameter, gripLength, gripHeight, splitHeight, railHeight } = size;
  const { padWidth, padHeight, padDepth } = size;
  const tube: Measure = times(0.5, diameter);
  const palm: Measure = times(0.5, size.gripDiameter);
  const tubes = { matter: "aluminium", bore: less(tube, params.tubeWall ?? WALL) } as const;
  const foot = rubberFoot(tube, [0, 0, 0]);
  const railTop: Measure = less(length, padHeight);
  const grip: IObjectPart.Point = [0, gripHeight, 0];
  const pieces: Record<string, IObjectPart.IPiece> = {
    foot: foot.piece,
    shaft: rodPiece(tube, less(splitHeight, foot.seat), {
      ...tubes,
      at: [0, times(0.5, plus(foot.seat, splitHeight)), 0],
    }),
  };
  for (const [side, sign] of [["front", 1], ["back", -1]] as const) {
    // The rails stand at the two ends of the handgrip.
    const z: Measure = times(0.5 * sign, plus(gripLength, diameter));
    pieces[`${side}Fork`] = rodBetween(tube, [0, splitHeight, 0], [0, railHeight, z], tubes);
    pieces[`${side}Bend`] = ballPiece(tube, { matter: "plastic", at: [0, railHeight, z] });
    pieces[`${side}Rail`] = rodPiece(tube, less(railTop, railHeight), {
      ...tubes,
      at: [0, times(0.5, plus(railHeight, railTop)), z],
    });
  }
  return declareObjectPart({
    kg,
    pieces: dressPieces(
      {
        ...pieces,
        handgrip: rodPiece(palm, gripLength, {
          matter: "plastic",
          at: grip,
          turn: OBJECT_TURNS.Y_TO_POS_Z,
        }),
        pad: boxPiece([padDepth, padHeight, padWidth], {
          matter: "foam",
          at: [0, less(length, times(0.5, padHeight)), 0],
        }),
      },
      [...AID_DRESSES, ...AXILLARY_CRUTCH_DRESS],
    ),
    sites: {
      grip: bodyGrip(grip, "z+y", gripLength, palm, { matter: "plastic" }),
      tip: foot.contact,
      pad: {
        at: [0, length, 0],
        surface: { type: "rectangle", width: padDepth, depth: padWidth },
        matter: "foam",
      },
    },
  });
}
