import type { IAutoMovieGarmentDeclaration } from "@automovie/interface";

import { GARMENT_STAND } from "../garment-pattern/GARMENT_STAND";

/**
 * One side's front of a band round the neck, from the centre front at the
 * chart's origin out to the shoulder: runs `bottom`, `side`, `top` and `front`. With
 * a lap it also runs past the centre along `lap`, and `front` comes down there in a
 * round corner, as `designs/simon/src/collarstand.mjs` 37-57 of
 * freesewing/freesewing `8a8de5a271` (MIT, Joost De Cock) draws a stand.
 *
 * It follows `Turtle` in `assets/garment_programs/collars.py` 130-176 of
 * maria-korosteleva/GarmentCode `d449629979` (MIT, Maria Korosteleva), a
 * straight band as long as its part of the neckline, cut in two in front.
 *
 * The length is the unknown `<side>.neckFront`.
 */
export function collarFront(props: {
  side: "left" | "right";
  /** The band's name, the second word of the piece's. */
  band: string;
  height: number;
  /** Height of the bottom over the shoulder's tip before sewing. */
  level: IAutoMovieGarmentDeclaration.Coordinate;
  /** It starts turned down over the band round the neck. Absent: it is that band. */
  turned?: true;
  allowance: number;
  /** Degrees between the bottom and the front edge. Absent: a right angle. */
  angle?: number;
  /** The opening the front edge bounds. */
  opening: string;
  /** Another band is sewn to the top. */
  sewn?: true;
  /** How far it runs past the centre front, and the pieces its round end is drawn with. */
  lap?: number;
  segments?: number;
}): IAutoMovieGarmentDeclaration.IPiece {
  const { side, band, height, level, allowance, angle, opening, lap = 0 } = props;
  const shoulder: IAutoMovieGarmentDeclaration.Coordinate = {
    at: 0,
    plus: { [`${side}.neckFront`]: 1 },
  };
  return {
    id: `${side}.${band}`,
    grain: { x: 0, y: 1 },
    mirror: side === "right",
    placement: {
      translation: {
        x: (side === "left" ? 1 : -1) * GARMENT_STAND.middle,
        y: level,
        z: GARMENT_STAND.collar.front,
      },
      around: "neck",
      ...(props.turned ? { turn: { x: 180 }, layer: 1 } : {}),
    },
    points:
      angle === undefined
        ? [{ type: "point", id: "tip", x: 0, y: height }]
        : [
            // The front edge leans out past the centre, up to the band's height.
            {
              type: "shift",
              id: "aim",
              from: { x: 0, y: 0 },
              degrees: 180 - angle,
              length: height,
            },
            {
              type: "meet",
              id: "tip",
              a: [{ x: 0, y: 0 }, "aim"],
              b: [
                { x: 0, y: height },
                { x: shoulder, y: height },
              ],
            },
          ],
    runs: [
      ...(lap ? [{ id: "lap", from: { x: -lap, y: 0 }, allowance }] : []),
      { id: "bottom", from: { x: 0, y: 0 }, allowance },
      { id: "side", from: { x: shoulder, y: 0 }, allowance },
      {
        id: "top",
        from: { x: shoulder, y: height },
        allowance,
        ...(props.sewn ? {} : { opening: "neck" }),
      },
      {
        id: "front",
        from: "tip",
        ...(lap ? { bend: [{ x: -lap, y: height }, { x: -lap, y: height / 2 }] as const, segments: props.segments } : {}),
        allowance,
        opening,
      },
    ],
  };
}
