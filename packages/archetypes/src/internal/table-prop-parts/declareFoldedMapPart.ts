import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypePaper } from "../../models/props/equipment/AutoMovieArchetypePaper";
import { quotient } from "../authored-measures/quotient";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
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
  const panels = params.panels ?? 2;
  const colors = { ...PAPER_COLORS, ...params.colors };
  const layer: Measure = times(quotient<never>(1, panels), thickness);
  const near: Measure = times(0.5, length);
  const paper = { matter: "paper" } as const;
  const count = { name: "panels", value: panels, least: 2, reason: "A crease joins two panels." };
  const base = (height: Measure) => boxPiece([width, height, length], {
    ...paper,
    kgPerM3: STACKED,
    color: colors.paper,
    roughness: 0.9,
    at: [0, times(0.5, height), 0],
  });
  const fold = (
    index: Measure, id: string, move: string, side: 1 | -1, on?: string,
  ): IObjectPart.IGroupBody => ({
    pieces: {
      [id]: boxPiece([width, layer, length], {
        ...paper,
        kgPerM3: STACKED,
        color: colors.folded,
        roughness: 0.9,
        at: [0, times(sum<string>(index, 0.5), layer), 0],
        on: move,
      }),
    },
    moves: {
      [move]: {
        type: "hinge",
        range: [0, 180],
        at: [times(scaled<never>(0.5, side), width), times(index, layer), 0],
        turn: side === 1 ? OBJECT_TURNS.Y_TO_NEG_Z : OBJECT_TURNS.Y_TO_POS_Z,
        ...(on && { on }),
      },
    },
  });
  const later = (side: 1 | -1) => fold(
    { dimension: "{crease}" }, "panel{crease}", "fold-{crease}", side, "fold-{crease.previous}",
  );
  // The free edge is across from the uppermost crease.
  const exposed = (on: string, side: number): IObjectPart.IGroupBody => ({
    sites: {
      face: {
        ...paper,
        at: [0, thickness, 0],
        surface: { type: "rectangle", width, depth: length },
        on,
      },
      foldEdge: bodyGrip(
        [times(side, width), less(thickness, times(0.5, layer)), 0],
        "z+y",
        length,
        times(0.5, layer),
        { ...paper, on },
      ),
    },
  });
  return declareObjectPart({
    kg,
    pieces: {},
    groups: [{
      index: "sheet",
      count,
      oddCount: exposed("fold-{sheet.last}", 0.5),
      evenCount: {
        groups: [{
          index: "extraPanel",
          count,
          extra: -2,
          empty: exposed("fold", -0.5),
          atFirst: exposed("fold-{sheet.last}", -0.5),
        }],
      },
      empty: { pieces: { map: base(thickness) } },
      atFirst: {
        pieces: { map: base(layer) },
        groups: [{
          index: "joint",
          first: 1,
          extra: -1,
          count,
          atFirst: fold(1, "panel1", "fold", 1),
          atSecond: {
            ...fold(2, "panel2", "fold-2", -1, "fold"),
            groups: [{
              index: "crease",
              first: 3,
              extra: -3,
              count,
              odd: later(1),
              even: later(-1),
            }],
          },
        }],
        sites: {
          grip: bodyGrip([0, times(0.5, thickness), near], "x+z", width, times(0.5, thickness), paper),
          supportGrip: bodyGrip([0, times(0.5, layer), near], "x+z", width, times(0.5, layer), paper),
        },
      },
    }],
  });
}
