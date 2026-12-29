import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeToothbrush } from "../../models/props/equipment/AutoMovieArchetypeToothbrush";
import { builtCount } from "../authored-measures/builtCount";
import { MATERIAL_DENSITIES } from "../authored-measures/MATERIAL_DENSITIES";
import { MEASURE } from "../authored-measures/MEASURE";
import { SURFACE_ROUGHNESS } from "../authored-measures/SURFACE_ROUGHNESS";
import { TOOTHBRUSH_COLORS } from "../handheld-accessories/TOOTHBRUSH_COLORS";
import { TOOTHBRUSH_DRESS } from "../handheld-accessories/TOOTHBRUSH_DRESS";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { bodyGrip } from "../object-parts/bodyGrip";
import { boxPiece } from "../object-parts/boxPiece";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { ownSizes } from "../object-parts/ownSizes";
import { rodPiece } from "../object-parts/rodPiece";
import { dressPieces } from "../stage-prop-parts/dressPieces";

type Measure = IObjectPart.Measure;

const { plus, less, times } = MEASURE;

/**
 * Density of a handle moulded of plastic and rubber, kg/m³. With it the reference brush has its
 * mass.
 */
const MOULDED: number = 1180;

/** The tufts of a row whose author counts none; so many stand on the reference head. */
const TUFTS: number = 7;

/**
 * A toothbrush lying on the ground along `+Z`: a round handle from its butt and, as wide as the
 * handle, the head that ends it with its rows of tufts standing up.
 */
export function declareToothbrushPart(
  params: AutoMovieArchetypeToothbrush.IPartParams,
  reference: Readonly<
    Record<"length" | "width" | "mass" | "headLength" | "headHeight", number>
  >,
  build: AutoMovieArchetypeToothbrush.IBuild,
): IAutoMoviePartAssembly {
  const { size, kg } = ownSizes(reference, params, [
    params.bristleHeight,
    params.tufts,
    params.build,
  ]);
  const { length, width, headLength, headHeight } = size;
  const radius: Measure = times(0.5, width);
  const neck: Measure = less(length, headLength);
  const bristles: Measure = params.bristleHeight ?? times(0.6, headHeight);
  const plate: Measure = less(headHeight, bristles);
  const headZ: Measure = less(length, times(0.5, headLength));
  const colors = { ...TOOTHBRUSH_COLORS, ...params.colors };
  const roughness: number = SURFACE_ROUGHNESS.mouldedPlastic;
  const stated: number = params.tufts ?? TUFTS;
  const tufts: number = builtCount(stated, 1);
  const rows: number = builtCount(build.rows, 1);
  const outermost: number = ((rows - 1) / 2) * build.rowSpacing;
  // The tufts keep the border at the head's ends that they keep at its sides.
  const course: Measure = less(headLength, times(1 - 2 * outermost, width));
  const pieces: Record<string, IObjectPart.IPiece> = {
    handle: rodPiece(radius, neck, {
      matter: "plastic",
      kgPerM3: MOULDED,
      color: colors.handle,
      roughness,
      at: [0, radius, times(0.5, neck)],
      turn: OBJECT_TURNS.Y_TO_POS_Z,
    }),
    head: boxPiece([width, plate, headLength], {
      matter: "plastic",
      color: colors.head,
      roughness,
      at: [0, times(0.5, plate), headZ],
    }),
  };
  for (let row: number = 0; row < rows; ++row)
    for (let index: number = 0; index < tufts; ++index)
      pieces[`tuft${row + 1}At${index + 1}`] = rodPiece(times(build.tuft / 2, width), bristles, {
        matter: "plastic",
        kgPerM3: MATERIAL_DENSITIES.nylon,
        color: colors.tufts,
        roughness: SURFACE_ROUGHNESS.bristles,
        at: [
          times(row * build.rowSpacing - outermost, width),
          plus(plate, times(0.5, bristles)),
          plus(headZ, times(tufts === 1 ? 0 : index / (tufts - 1) - 0.5, course)),
        ],
      });
  return declareObjectPart({
    counts: {
      tufts: { count: stated, least: 1, reason: "Each row holds a tuft." },
      rows: { count: build.rows, least: 1, reason: "The brush has a row of tufts." },
    },
    kg,
    pieces: dressPieces(pieces, TOOTHBRUSH_DRESS),
    sites: {
      grip: bodyGrip([0, radius, times(0.5, neck)], "z+y", neck, radius, { matter: "plastic" }),
      face: {
        at: [0, headHeight, headZ],
        surface: { type: "rectangle", width, depth: headLength },
        matter: "plastic",
      },
    },
  });
}
