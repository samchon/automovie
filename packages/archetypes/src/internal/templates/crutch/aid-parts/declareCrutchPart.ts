import { CRUTCH_REFERENCE } from "./CRUTCH_REFERENCE";
import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeCrutch } from "../../../../templates/props/AutoMovieArchetypeCrutch";
import { MEASURE } from "../authored-measures/MEASURE";
import { publishedSize } from "../authored-measures/publishedSize";
import { scaled } from "../authored-measures/scaled";
import { CRUTCH_BANDS } from "../handheld-accessories/CRUTCH_BANDS";
import { CRUTCH_PUBLISHED } from "../handheld-accessories/CRUTCH_PUBLISHED";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { ownSizes } from "../object-parts/ownSizes";
import { rodBetween } from "../object-parts/rodBetween";
import { rodPiece } from "../object-parts/rodPiece";
import { turnedPiece } from "../object-parts/turnedPiece";
import { dressPieces } from "../stage-prop-parts/dressPieces";
import { AID_DRESSES } from "./AID_DRESSES";
import { aidHandle } from "./aidHandle";
import { declareTubularAid } from "./declareTubularAid";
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
  params: AutoMovieArchetypeCrutch.IPartParams = {},
): IAutoMoviePartAssembly {
  const reference: typeof AutoMovieArchetypeCrutch.REFERENCE = CRUTCH_REFERENCE;
  const { size, kg } = ownSizes(
    { ...reference, ...CRUTCH_PUBLISHED, height: publishedSize(CRUTCH_BANDS.height) },
    params,
    [params.tubeWall, params.handle],
  );
  const { height, shaft, cuffSection } = size;
  const tubeWall: Measure = params.tubeWall ?? WALL;
  const tubes = {
    matter: "aluminium",
    bore: less(shaft, tubeWall),
  } as const;
  const foot = rubberFoot(shaft, [0, 0, 0], { radius: size.baseRadius, height: size.baseHeight });

  // The post ends in an upright stem behind the band, so the opening stays round.
  const cuffY: Measure = plus(height, size.rise);
  const back: Measure = times(-1, size.topSetback);
  const opening: Measure = times(0.5, size.cuffDiameter);
  const wall: Measure = times(2, times(BAND.thick, cuffSection));
  const half: Measure = times(BAND.high, cuffSection);
  const cuff: IObjectPart.Point = [0, cuffY, plus(back, shaft, opening)];
  const middle: Measure = plus(opening, times(0.5, wall));

  const held = aidHandle(params.handle, [0, height, 0], size);
  return declareTubularAid("crutch", {
    height, shaft, cuffSection, tubeWall,
    baseRadius: size.baseRadius,
    baseHeight: size.baseHeight,
    rise: size.rise,
    topSetback: size.topSetback,
    cuffDiameter: size.cuffDiameter,
    ...held.bindings,
  }, [
    {
      terms: { shaft: 1, tubeWall: -1 },
      minimum: 0,
      open: "minimum",
      reason: "The shaft radius leaves an open bore.",
    },
    {
      terms: { height: 1, baseHeight: -1 },
      minimum: 0,
      open: "minimum",
      reason: "The foot ends below the handle socket.",
    },
    {
      terms: { baseRadius: foot.lipShare, shaft: -1 },
      minimum: 0,
      open: "minimum",
      reason: "The lip of the rubber foot surrounds the shaft.",
    },
    {
      terms: { rise: 1, cuffSection: scaled<never>(-1, BAND.high) },
      minimum: 0,
      open: "minimum",
      reason: "The inclined post rises from the socket to the bottom of the cuff.",
    },
  ], {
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
