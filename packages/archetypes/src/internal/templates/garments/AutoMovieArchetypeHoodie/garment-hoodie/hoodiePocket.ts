import type {
  IAutoMovieGarmentDeclaration,
  IAutoMovieGarmentOverlay,
} from "@automovie/interface";

import type { AutoMovieArchetypeHoodie } from "../../../../../templates/garments/AutoMovieArchetypeHoodie";
import { GARMENT_STAND } from "../garment-pattern/GARMENT_STAND";
import type { IGarmentPart } from "../garment-pattern/IGarmentPart";

type Coordinate = IAutoMovieGarmentDeclaration.Coordinate;
type Run = IAutoMovieGarmentDeclaration.IRun;

const SIDES = ["left", "right"] as const;

/**
 * The kangaroo pocket, a patch that both hands enter from the sides. It crosses a
 * closed front. On a zipper it ends beside both facings, half on each side.
 */
export function hoodiePocket(
  params: AutoMovieArchetypeHoodie.IParams<IAutoMovieGarmentDeclaration.Formula>,
  pocket: AutoMovieArchetypeHoodie.IPocket,
): IGarmentPart {
  const { placket } = params;
  const { seam, hem } = params.allowance;
  const { level } = pocket;
  const figures: IAutoMovieGarmentDeclaration.IFigure[] = [
    { id: "pocket.level", value: { type: "sum", values: [level, pocket.height] } },
    { id: "pocket.width", value: pocket.width },
    { id: "pocket.top", value: pocket.top },
    { id: "pocket.facing", value: { type: "product", values: [2, placket] } },
  ];
  const top = { at: 0, plus: { "pocket.level": 1 } };
  const wide = { at: 0, plus: { "pocket.width": 0.5 } };
  const narrow = { at: 0, plus: { "pocket.top": 0.5 } };
  const placement = (x: number): IAutoMovieGarmentDeclaration.IPlacement => ({
    translation: {
      x,
      y: { at: 0, plus: { hemLevel: 1 } },
      z: GARMENT_STAND.lapel,
    },
    around: "trunk",
    layer: 1,
  });
  const run = (id: string, x: Coordinate, y: Coordinate): Run => ({
    id,
    from: { x, y },
    allowance: seam,
  });
  const mouth = (side: string, x: Coordinate, y: Coordinate): Run => ({
    id: `mouth.${side}`,
    from: { x, y },
    allowance: hem,
    opening: `${side}.pocket`,
  });
  if (params.stations !== undefined)
    return {
      figures,
      pieces: SIDES.map((side) => ({
        id: `${side}.pocket`,
        grain: { x: 0, y: 1 },
        mirror: side === "right",
        placement: placement(side === "left" ? GARMENT_STAND.middle : -GARMENT_STAND.middle),
        runs: [
          run("bottom", placket, level),
          mouth(side, wide, level),
          run("top", narrow, top),
          run("centre", placket, top),
        ],
      })),
      overlays: SIDES.map((side) => ({
        id: `${side}.pocket`,
        runs: ["top", "centre", "bottom"].map((edge) => ({
          panel: `${side}.pocket`,
          edge,
          // The receiver keeps its point order when the stitch loop reverses.
          from: side === "right" ? 1 : 0,
          to: side === "right" ? 0 : 1,
        })),
        onto: {
          piece: `${side}.front`,
          points: [
            { x: narrow, y: top },
            { x: placket, y: top },
            { x: placket, y: level },
            { x: wide, y: level },
          ],
        },
      })),
    };
  // One run on each piece below, counterclockwise from the lower right corner,
  // with the chart's `X` toward the wearer's left. The pieces state their `X` from
  // the middle outward. The first coordinate is on the pocket, the next two on the torso.
  const rightEdge = { at: 0, plus: { "pocket.facing": -0.5 } };
  const rows = [
    ["bottom", "right.front", { at: 0, plus: { "pocket.width": -0.5 } }, wide, placket, level],
    ["bottom", "right.placket", rightEdge, placket, 0, level],
    ["bottom", "left.placket", 0, 0, placket, level],
    ["bottom", "left.front", placket, placket, wide, level],
    ["top", "left.front", narrow, narrow, placket, top],
    ["top", "left.placket", placket, placket, 0, top],
    ["top", "right.placket", 0, 0, placket, top],
    ["top", "right.front", rightEdge, placket, narrow, top],
  ] as const;
  const runs: Run[] = rows.map(([edge, piece, x, , , y]) =>
    run(`${edge}.${piece}`, x, y),
  );
  return {
    figures,
    pieces: [
      {
        id: "pocket",
        grain: { x: 0, y: 1 },
        placement: placement(0),
        runs: [
          ...runs.slice(0, 4),
          mouth("left", wide, level),
          ...runs.slice(4),
          mouth("right", { at: 0, plus: { "pocket.top": -0.5 } }, top),
        ],
      },
    ],
    overlays: rows.map(
      ([edge, piece, , from, to, y]): IAutoMovieGarmentOverlay => ({
        id: `pocket.${edge}.${piece}`,
        runs: [{ panel: "pocket", edge: `${edge}.${piece}`, from: 0, to: 1 }],
        onto: {
          piece,
          points: [
            { x: from, y },
            { x: to, y },
          ],
        },
      }),
    ),
  };
}
