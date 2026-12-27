import type {
  IAutoMovieGarmentDeclaration,
  IAutoMovieGarmentOverlay,
} from "@automovie/interface";

import type { AutoMovieArchetypeHoodie as Hoodie } from "../../models/garment/AutoMovieArchetypeHoodie";
import { GARMENT_STAND } from "../garment-pattern/GARMENT_STAND";
import type { IGarmentPart } from "../garment-pattern/IGarmentPart";

type Run = IAutoMovieGarmentDeclaration.IRun;

const SIDES = ["left", "right"] as const;

/**
 * The kangaroo pocket, a patch that both hands enter from the sides. It crosses a
 * closed front. On a zipper it ends beside both facings, half on each side.
 */
export function hoodiePocket(
  params: Hoodie.IParams,
  pocket: Hoodie.IPocket,
): IGarmentPart {
  const { placket } = params;
  const { seam, hem } = params.allowance;
  const { level } = pocket;
  const top: number = level + pocket.height;
  const wide: number = pocket.width / 2;
  const narrow: number = pocket.top / 2;
  const placement = (x: number): IAutoMovieGarmentDeclaration.IPlacement => ({
    translation: {
      x,
      y: { at: 0, plus: { hemLevel: 1 } },
      z: GARMENT_STAND.lapel,
    },
    around: "trunk",
    layer: 1,
  });
  const run = (id: string, x: number, y: number): Run => ({
    id,
    from: { x, y },
    allowance: seam,
  });
  const mouth = (side: string, x: number, y: number): Run => ({
    id: `mouth.${side}`,
    from: { x, y },
    allowance: hem,
    opening: `${side}.pocket`,
  });
  if (params.stations !== undefined)
    return {
      pieces: SIDES.map((side) => ({
        id: `${side}.pocket`,
        grain: { x: 0, y: 1 },
        mirror: side === "right",
        placement: placement((side === "left" ? 1 : -1) * GARMENT_STAND.middle),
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
          from: 0,
          to: 1,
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
  // the middle outward, so each row has the sign of its side.
  const rows = [
    ["bottom", "right.front", -1, wide, placket, level],
    ["bottom", "right.placket", -1, placket, 0, level],
    ["bottom", "left.placket", 1, 0, placket, level],
    ["bottom", "left.front", 1, placket, wide, level],
    ["top", "left.front", 1, narrow, placket, top],
    ["top", "left.placket", 1, placket, 0, top],
    ["top", "right.placket", -1, 0, placket, top],
    ["top", "right.front", -1, placket, narrow, top],
  ] as const;
  const runs: Run[] = rows.map(([edge, piece, across, from, _to, y]) =>
    run(`${edge}.${piece}`, across * from, y),
  );
  return {
    pieces: [
      {
        id: "pocket",
        grain: { x: 0, y: 1 },
        placement: placement(0),
        runs: [
          ...runs.slice(0, 4),
          mouth("left", wide, level),
          ...runs.slice(4),
          mouth("right", -narrow, top),
        ],
      },
    ],
    overlays: rows.map(
      ([edge, piece, _across, from, to, y]): IAutoMovieGarmentOverlay => ({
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
