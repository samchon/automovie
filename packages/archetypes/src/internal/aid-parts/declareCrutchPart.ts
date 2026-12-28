import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeCrutch } from "../../models/props/equipment/AutoMovieArchetypeCrutch";
import { MEASURE } from "../authored-measures/MEASURE";
import { publishedSize } from "../authored-measures/publishedSize";
import { CRUTCH_BANDS } from "../handheld-accessories/CRUTCH_BANDS";
import { CRUTCH_PUBLISHED } from "../handheld-accessories/CRUTCH_PUBLISHED";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { bodyGrip } from "../object-parts/bodyGrip";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { fitHandle } from "../object-parts/fitHandle";
import { ownSizes } from "../object-parts/ownSizes";
import { rodBetween } from "../object-parts/rodBetween";
import { rodPiece } from "../object-parts/rodPiece";
import { turnedPiece } from "../object-parts/turnedPiece";
import { dressPieces } from "../stage-prop-parts/dressPieces";
import { AID_DRESSES } from "./AID_DRESSES";
import { rubberFoot } from "./rubberFoot";

type Measure = IObjectPart.Measure;

const { plus, less, times } = MEASURE;

/** Wall of the tubes, metres. With it the reference crutch has its published mass. */
const WALL: number = 0.002;

/**
 * Half the height and half the thickness of the cuff's band in the middle of its bend, of
 * `cuffSection`, and how its height falls off toward its two ends.
 */
const BAND = { high: 2.7, thick: 0.4 } as const;
const FALL = [[0, 1], [0.06, 1.8], [0.25, 2.5], [0.5, 2.7], [0.75, 2.5], [0.94, 1.8], [1, 1]] as const;

/**
 * A forearm crutch that stands on its rubber foot, its handle toward `+Z`. The post leans back
 * from the handle to the middle of the half cuff, which is open to the front.
 */
export function declareCrutchPart(
  params: AutoMovieArchetypeCrutch.IPartParams,
  reference: typeof AutoMovieArchetypeCrutch.REFERENCE,
): IAutoMoviePartAssembly {
  const { size, kg } = ownSizes(
    { ...reference, ...CRUTCH_PUBLISHED, height: publishedSize(CRUTCH_BANDS.height) },
    params,
    [params.tubeWall, params.handle],
  );
  const { height, shaft, cuffSection, handleLength } = size;
  const palm: Measure = times(0.5, size.handleDiameter);
  const tubes = {
    matter: "aluminium",
    bore: less(shaft, params.tubeWall ?? WALL),
  } as const;
  const foot = rubberFoot(shaft, [0, 0, 0], { radius: size.baseRadius, height: size.baseHeight });

  // The post ends in an upright stem behind the band, so the opening stays round.
  const cuffY: Measure = plus(height, size.rise);
  const back: Measure = times(-1, size.topSetback);
  const opening: Measure = times(0.5, size.cuffDiameter);
  const wall: Measure = times(2 * BAND.thick, cuffSection);
  const half: Measure = times(BAND.high, cuffSection);
  const cuff: IObjectPart.Point = [0, cuffY, plus(back, shaft, opening)];
  const middle: Measure = plus(opening, times(0.5, wall));

  const grip: IObjectPart.Point = [0, height, times(0.5, handleLength)];
  const held = fitHandle(
    params.handle,
    { at: [0, height, 0], turn: OBJECT_TURNS.Y_TO_POS_Z },
    {
      pieces: {
        handle: rodPiece(palm, handleLength, {
          matter: "plastic",
          at: grip,
          turn: OBJECT_TURNS.Y_TO_POS_Z,
        }),
      },
      sites: { grip: bodyGrip(grip, "z+y", handleLength, palm, { matter: "plastic" }) },
    },
  );
  return declareObjectPart({
    kg,
    pieces: dressPieces(
      {
        foot: foot.piece,
        shaft: rodPiece(shaft, less(height, foot.seat), {
          ...tubes,
          at: [0, times(0.5, plus(foot.seat, height)), 0],
        }),
        cuffPost: rodBetween(shaft, [0, height, 0], [0, less(cuffY, half), back], tubes),
        cuffStem: rodPiece(shaft, times(2, half), { ...tubes, at: [0, cuffY, back] }),
        ...held.pieces,
        cuff: {
          ...turnedPiece(
            [
              { y: times(-1, half), radius: plus(opening, wall), bore: opening },
              { y: half, radius: plus(opening, wall), bore: opening },
            ],
            // The angle runs from `+X` toward `+Z`, so this half lies behind.
            { matter: "plastic", at: cuff, arc: { from: 180, to: 360 } },
          ),
          drawing: {
            type: "finish",
            bodies: [
              {
                // The band bends about the front face of its own box.
                at: { z: 1 },
                form: {
                  type: "swept",
                  spine: {
                    type: "arc",
                    axis: "y",
                    from: 90,
                    to: 270,
                    half: [[0, middle], [0, middle]],
                  },
                  stations: FALL.map(([at, high]) => ({
                    at,
                    section: {
                      type: "ellipse",
                      half: [[0, times(high, cuffSection)], [0, times(0.5, wall)]],
                      power: 6,
                    },
                  })),
                },
              },
            ],
          },
        },
      },
      AID_DRESSES,
    ),
    components: held.components,
    sites: {
      tip: foot.contact,
      cuff: { at: cuff, surface: { type: "round", radius: opening } },
      ...held.sites,
    },
  });
}
