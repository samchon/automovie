import type { IAutoMovieGarmentDeclaration } from "@automovie/interface";

import { GARMENT_STAND } from "../garment-pattern/GARMENT_STAND";

/**
 * One side's front of a band round the neck, from the centre front at the
 * chart's origin out to the shoulder: runs `bottom`, `side`, `top` and `front`.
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
  level: number;
  allowance: number;
  /** Degrees between the bottom and the front edge. Absent: a right angle. */
  angle?: number;
  /** The opening the front edge bounds. */
  opening: string;
  /** Another band is sewn to the top. */
  sewn?: true;
  /** Height of a button on the front edge. */
  button?: number;
}): IAutoMovieGarmentDeclaration.IPiece {
  const { side, band, height, level, allowance, angle, opening, button } = props;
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
        allowance,
        opening,
        ...(button === undefined ? {} : { through: [{ x: 0, y: button }] }),
      },
    ],
  };
}
