import type { IAutoMovieGarmentDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeShirt } from "../../../../../templates/garments/AutoMovieArchetypeShirt";
import { shirtBlock } from "./shirtBlock";

/**
 * The shoulder line and the neckline of one face, from the shoulder to the
 * centre. The hem lies along `Y = 0`, and the centre line at `X = 0`.
 *
 * The caller states how deep the neck is cut. A front's neckline is cut where its
 * facing ends.
 *
 * The points read the figures `<face>.slopeTurn`, the direction of the shoulder line,
 * and `<face>.neck`, the neckline's height, which `declareShirt` states.
 *
 * @param lap Signed chart coordinate of the front edge beyond the centre.
 * @param lapel The neckline runs straight, as the roll line of a lapel does that goes on
 *   from it.
 * @reference [FreeSewing](https://github.com/freesewing/freesewing): the steps of its body
 *   block, which fits the neck's depth to a collar; the facing that cuts the neckline of
 *   its shirt; and the lapel of its jacket, which breaks at the front's edge and rolls
 *   straight up to the neck
 */
export function shirtNeck(
  params: AutoMovieArchetypeShirt.IDraft<IAutoMovieGarmentDeclaration.Formula>,
  shoulder: IAutoMovieGarmentDeclaration.Formula,
  face: "front" | "back",
  lap: IAutoMovieGarmentDeclaration.Coordinate = 0,
  lapel: boolean = false,
  side?: "left" | "right",
): {
  points: readonly IAutoMovieGarmentDeclaration.Construction[];
  curve: IAutoMovieGarmentDeclaration.ICurve;
} {
  const { torso, halfNeck } = params;
  const { neck } = shirtBlock(params);
  const coord = (
    value: IAutoMovieGarmentDeclaration.Formula,
    id: string,
  ): IAutoMovieGarmentDeclaration.Coordinate =>
    typeof value === "number" ? value : { at: 0, plus: { [id]: 1 } };
  const shoulderCoord = coord(shoulder, `${side ?? "left"}.shoulder`);
  const torsoCoord = coord(torso, "torso");
  const halfNeckCoord = coord(halfNeck, "halfNeck");
  const level: IAutoMovieGarmentDeclaration.Coordinate = {
    at: 0,
    plus: { [`${face}.neck`]: 1 },
  };
  const curve: IAutoMovieGarmentDeclaration.ICurve = {
    from: "neck",
    // 207-208.
    bend: lapel ? "neckMiddle"
      : face === "front"
        ? ["neckHandle", "centreHandle"]
        : ["neckCorner", "neckline"],
    to: "neckline",
  };
  return {
    curve,
    points: [
      // 81-93. The caller measures up to the shoulder's tip instead of the neck.
      { type: "point", id: "tip", x: shoulderCoord, y: torsoCoord },
      {
        type: "shift",
        id: "slope",
        from: "tip",
        degrees: { at: 0, plus: { [`${face}.slopeTurn`]: 1 } },
        length: shoulderCoord,
      },
      {
        type: "meet",
        id: "neck",
        a: ["tip", "slope"],
        b: [
          { x: halfNeckCoord, y: 0 },
          { x: halfNeckCoord, y: torsoCoord },
        ],
      },
      // 186-187 and 197-202: square to the shoulder, down to the neck's depth.
      { type: "point", id: "neckline", x: lap, y: level },
      {
        type: "rotate",
        id: "neckDown",
        point: "tip",
        about: "neck",
        degrees: -90,
      },
      {
        type: "meet",
        id: "neckCorner",
        a: ["neck", "neckDown"],
        b: ["neckline", { x: halfNeckCoord, y: level }],
      },
      ...(lapel ? [{ type: "toward", id: "neckMiddle", from: "neck", to: "neckline", fraction: 1 / 2 } as const] : []),
      ...(face === "front"
        ? ([
            // 203-204.
            {
              type: "toward",
              id: "neckHandle",
              from: "neck",
              to: "neckCorner",
              fraction: neck.shoulder,
            },
            {
              type: "toward",
              id: "centreHandle",
              from: "neckline",
              to: "neckCorner",
              fraction: neck.centre,
            },
            { type: "cross", id: "facing", curve, x: params.placket },
          ] as const)
        : []),
    ],
  };
}
