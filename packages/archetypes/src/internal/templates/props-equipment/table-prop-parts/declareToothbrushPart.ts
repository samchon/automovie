import { TOOTHBRUSH_REFERENCE } from "./TOOTHBRUSH_REFERENCE";
import { TOOTHBRUSH_BUILD } from "../handheld-accessories/TOOTHBRUSH_BUILD";
import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeToothbrush } from "../../../../templates/props/AutoMovieArchetypeToothbrush";
import { MATERIAL_DENSITIES } from "../authored-measures/MATERIAL_DENSITIES";
import { MEASURE } from "../authored-measures/MEASURE";
import { SURFACE_ROUGHNESS } from "../authored-measures/SURFACE_ROUGHNESS";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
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
 * Density of a handle moulded of plastic and rubber, kg/m쨀. With it the reference brush has its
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
  params: AutoMovieArchetypeToothbrush.IPartParams = {},
): IAutoMoviePartAssembly {
  const reference: Readonly<
    Record<"length" | "width" | "mass" | "headLength" | "headHeight", number>
  > = TOOTHBRUSH_REFERENCE;
  const build: AutoMovieArchetypeToothbrush.IBuild = { ...TOOTHBRUSH_BUILD, ...params.build };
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
  const row = { dimension: "{row.previous}" } as const;
  const index = { dimension: "{tuft.previous}" } as const;
  const outermost = scaled<never>(
    scaled<never>(0.5, difference<never>(build.rows, 1)),
    build.rowSpacing,
  );
  // The tufts keep the border at the head's ends that they keep at its sides.
  const course: Measure = less(headLength, times(difference<never>(1, scaled<never>(2, outermost)), width));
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
  const tuft = (z: Measure) => rodPiece(times(scaled<never>(0.5, build.tuft), width), bristles, {
    matter: "plastic",
    kgPerM3: MATERIAL_DENSITIES.nylon,
    yields: params.squeeze,
    color: colors.tufts,
    roughness: SURFACE_ROUGHNESS.bristles,
    at: [
      times(difference<string>(scaled<string>(row, build.rowSpacing), outermost), width),
      plus(plate, times(0.5, bristles)),
      z,
    ],
  });
  const position = less(MEASURE.over(index, less(stated, 1)), 0.5);
  const offCenter = { pieces: { "tuft{row}At{tuft}": tuft(plus(headZ, times(position, course))) } };
  const count = { name: "tufts", value: stated, least: 1, reason: "Each row holds a tuft." };
  return declareObjectPart({
    groups: [{
      count: { name: "rows", value: build.rows, least: 1, reason: "The brush has a row of tufts." },
      index: "row",
      first: 1,
      empty: { groups: [{ count, index: "tuft" }] },
      each: {
        groups: [{
          count,
          index: "tuft",
          first: 1,
          firstHalf: offCenter,
          atMiddle: { pieces: { "tuft{row}At{tuft}": tuft(headZ) } },
          lastHalf: offCenter,
        }],
      },
    }],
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
