import type { IAutoMovieGarmentDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeShirt as Shirt } from "../../models/garment/AutoMovieArchetypeShirt";
import { shirtBlock } from "./shirtBlock";

/**
 * The shoulder line and the neckline of one face, from the shoulder to the
 * centre. The hem lies along `Y = 0`, and the centre line at `X = 0`.
 *
 * The caller states how deep the neck is cut. A front's neckline is cut where its
 * facing ends.
 *
 * The points read the figures `slopeTurn`, the direction of the shoulder line,
 * and `<face>.neck`, the neckline's height, which `declareShirt` states.
 *
 * @param lap How far past the centre the neckline ends, at the front's edge.
 * @param lapel The neckline runs straight, as the roll line of a lapel does that goes on
 *   from it.
 * @reference freesewing/freesewing `8a8de5a271` (MIT), `designs/brian/src/base.mjs`:
 *   the steps. It fits the neck's depth to a collar.
 * @reference freesewing/freesewing `8a8de5a271` (MIT), `designs/simon/src/buttonplacket.mjs`
 *   36-43: `lineIntersectsCurve` cuts the neckline at the facing.
 * @reference freesewing/freesewing `8a8de5a271` (MIT), `designs/jaeger/src/front.mjs` 110-119:
 *   a lapel breaks at the front's edge and rolls straight up to the neck.
 */
export function shirtNeck(
  params: Shirt.IParams,
  shoulder: number,
  face: "front" | "back",
  lap: number = 0,
  lapel: boolean = false,
): {
  points: readonly IAutoMovieGarmentDeclaration.Construction[];
  curve: IAutoMovieGarmentDeclaration.ICurve;
} {
  const { torso, halfNeck } = params;
  const { neck } = shirtBlock(params);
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
      { type: "point", id: "tip", x: shoulder, y: torso },
      {
        type: "shift",
        id: "slope",
        from: "tip",
        degrees: { at: 0, plus: { slopeTurn: 1 } },
        length: shoulder,
      },
      {
        type: "meet",
        id: "neck",
        a: ["tip", "slope"],
        b: [
          { x: halfNeck, y: 0 },
          { x: halfNeck, y: torso },
        ],
      },
      // 186-187 and 197-202: square to the shoulder, down to the neck's depth.
      { type: "point", id: "neckline", x: -lap, y: level },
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
        b: ["neckline", { x: halfNeck, y: level }],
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
