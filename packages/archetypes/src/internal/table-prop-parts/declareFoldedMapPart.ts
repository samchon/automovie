import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypePaper } from "../../models/props/equipment/AutoMovieArchetypePaper";
import { builtCount } from "../authored-measures/builtCount";
import { MEASURE } from "../authored-measures/MEASURE";
import { publishedSize } from "../authored-measures/publishedSize";
import { PAPER_COLORS } from "../handheld-accessories/PAPER_COLORS";
import { STATIONERY_DRAW_BANDS } from "../handheld-accessories/STATIONERY_DRAW_BANDS";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { bodyGrip } from "../object-parts/bodyGrip";
import { boxPiece } from "../object-parts/boxPiece";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { ownSizes } from "../object-parts/ownSizes";

type Measure = IObjectPart.Measure;

const { less, times } = MEASURE;

/** Density of a folded stack with the air between its layers, kg/m³. With it the map has its mass. */
const STACKED: number = 462;

/**
 * A folded map lying flat, its head toward `-Z`: a stack of equal layers folded to and fro. Each
 * turns about the crease that it shares with the one below, at `+X` and `-X` by turns, so all of
 * them lie on one plane when the map is unfolded.
 */
export function declareFoldedMapPart(
  params: AutoMovieArchetypePaper.IFoldedMapPartParams,
  reference: Readonly<Record<"thickness" | "mass", number>>,
): IAutoMoviePartAssembly {
  const { map } = STATIONERY_DRAW_BANDS;
  const { size, kg } = ownSizes(
    { width: publishedSize(map.width!), length: publishedSize(map.length!), ...reference },
    params,
  );
  const { width, length, thickness } = size;
  const stated: number = params.panels ?? 2;
  const panels: number = builtCount(stated, 2);
  if (panels === 0)
    return declareObjectPart({
      pieces: {},
      counts: { panels: { count: stated, least: 2, reason: "A crease joins two panels." } },
    });
  const colors = { ...PAPER_COLORS, ...params.colors };
  const layer: Measure = times(1 / panels, thickness);
  const near: Measure = times(0.5, length);
  const paper = { matter: "paper" } as const;
  const crease = (index: number): string => (index === 0 ? "fold" : `fold-${index + 1}`);

  const pieces: Record<string, IObjectPart.IPiece> = {};
  const moves: Record<string, IObjectPart.IMove> = {};
  for (let index: number = 0; index < panels; ++index) {
    const above: boolean = index > 0;
    pieces[above ? `panel${index}` : "map"] = boxPiece([width, layer, length], {
      ...paper,
      kgPerM3: STACKED,
      color: above ? colors.folded : colors.paper,
      roughness: 0.9,
      at: [0, times((index + 0.5) / panels, thickness), 0],
      ...(above ? { on: crease(index - 1) } : {}),
    });
    if (!above) continue;
    const side: 1 | -1 = index % 2 === 1 ? 1 : -1;
    moves[crease(index - 1)] = {
      type: "hinge",
      range: [0, 180],
      at: [times(side / 2, width), times(index / panels, thickness), 0],
      turn: side === 1 ? OBJECT_TURNS.Y_TO_NEG_Z : OBJECT_TURNS.Y_TO_POS_Z,
      ...(index > 1 ? { on: crease(index - 2) } : {}),
    };
  }
  const last: string = crease(panels - 2);
  return declareObjectPart({
    kg,
    pieces,
    moves,
    sites: {
      grip: bodyGrip([0, times(0.5, thickness), near], "x+z", width, times(0.5, thickness), paper),
      supportGrip: bodyGrip([0, times(0.5, layer), near], "x+z", width, times(0.5, layer), paper),
      face: {
        ...paper,
        at: [0, thickness, 0],
        surface: { type: "rectangle", width, depth: length },
        on: last,
      },
      // The free edge of the uppermost panel, across from its crease.
      foldEdge: bodyGrip(
        [times(panels % 2 === 0 ? -0.5 : 0.5, width), less(thickness, times(0.5, layer)), 0],
        "z+y",
        length,
        times(0.5, layer),
        { ...paper, on: last },
      ),
    },
  });
}
