import type { IAutoMovieGarmentDeclaration } from "@automovie/interface";

import { GARMENT_STAND } from "../garment-pattern/GARMENT_STAND";

/**
 * One side's lapel, from the front's edge at the chart's origin out to the
 * shoulder: runs `bottom` along the neck, `gorge` along the collar, `notch`
 * where the lapel stands out past the seam, and the free edge `outer`.
 *
 * It follows `SimpleLapelPanel` in `assets/garment_programs/collars.py` 179-266
 * of maria-korosteleva/GarmentCode `d449629979` (MIT, Maria Korosteleva). The
 * length is the unknown `<side>.neckFront` of `fitCollar`.
 */
export function coatLapel(props: {
  side: "left" | "right";
  /** Depth of the collar, and height of the lapel's seam over the shoulder. */
  width: number;
  /** Length sewn to the collar. */
  gorge: number;
  /** Depth at the point beyond the seam. Absent: the lapel ends with it. */
  tip?: number;
  /** How far the front's edge lies past the centre. */
  lap: number;
  allowance: number;
  segments: number;
}): IAutoMovieGarmentDeclaration.IPiece {
  const { side, width, gorge, tip, lap, allowance, segments } = props;
  const shoulder: IAutoMovieGarmentDeclaration.Coordinate = {
    at: 0,
    plus: { [`${side}.neckFront`]: 1 },
  };
  const edge: IAutoMovieGarmentDeclaration.Point = { x: 0, y: 0 };
  return {
    id: `${side}.lapel`,
    grain: { x: 0, y: 1 },
    mirror: side === "right",
    placement: {
      translation: {
        x: (side === "left" ? 1 : -1) * (GARMENT_STAND.middle - lap),
        y: width,
        z: GARMENT_STAND.lapel,
      },
      around: "neck",
    },
    points: [
      { type: "point", id: "point", x: shoulder, y: tip ?? gorge },
      // The edge bulges by a fifth of its chord, three tenths down from the point.
      { type: "toward", id: "third", from: "point", to: edge, fraction: 0.3 },
      {
        type: "shift",
        id: "bulge",
        from: "third",
        degrees: {
          at: -90,
          of: [{ measure: "angle", from: "point", to: edge, times: 1 }],
        },
        length: {
          at: 0,
          of: [{ measure: "distance", from: "point", to: edge, times: 0.2 }],
        },
      },
    ],
    runs: [
      { id: "bottom", from: edge, allowance },
      { id: "gorge", from: { x: shoulder, y: 0 }, allowance },
      ...(tip === undefined
        ? []
        : [
            {
              id: "notch",
              from: { x: shoulder, y: gorge },
              allowance,
              opening: "neck",
            },
          ]),
      {
        id: "outer",
        from: "point",
        bend: "bulge",
        segments,
        allowance,
        opening: "neck",
      },
    ],
  };
}
