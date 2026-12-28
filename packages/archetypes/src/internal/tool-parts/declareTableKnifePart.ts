import type { IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypeSketch as Sketch } from "../../models/core/AutoMovieArchetypeSketch";
import type { AutoMovieArchetypeTableKnife } from "../../models/props/tool/AutoMovieArchetypeTableKnife";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { boxPiece } from "../object-parts/boxPiece";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { ownSizes } from "../object-parts/ownSizes";
import { product } from "../object-parts/product";
import { buttHandle } from "./buttHandle";

type Measure = IObjectPart.Measure;

/** Estimated thickness of the blade's back, of its width. */
const BACK: number = 0.1;

/** Straight steps round the end of the blade. */
const ROUNDING: number = 5;

/** A table knife on its butt, the back of the blade toward `-Z` and its edge toward `+Z`. */
export function declareTableKnifePart(
  params: AutoMovieArchetypeTableKnife.IPartParams,
  models: typeof AutoMovieArchetypeTableKnife.MODELS,
  reference: typeof AutoMovieArchetypeTableKnife.REFERENCE,
): IAutoMoviePartAssembly {
  const { size, kg } = ownSizes(
    { ...models[params.model ?? "eichenlaub"], ...reference } as Readonly<
      Record<"length" | "blade" | "bladeWidth" | "gripDiameter" | "mass", number>
    >,
    params,
    [params.bladeThickness, params.handle],
  );
  const { length, blade, bladeWidth } = size;
  const thickness: Measure = params.bladeThickness ?? scaled<string>(BACK, bladeWidth);
  const foot: Measure = difference<string>(length, blade);
  const middle: Measure = sum<string>(foot, scaled<string>(0.5, blade));
  const edge: Measure = scaled<string>(0.5, bladeWidth);
  const handle = buttHandle(params.handle, {
    end: foot,
    radius: scaled<string>(0.5, size.gripDiameter),
    matter: "steel",
    ...(params.gripLength !== undefined ? { gripLength: params.gripLength } : {}),
  });
  return declareObjectPart({
    kg,
    pieces: {
      blade: {
        ...boxPiece([thickness, blade, bladeWidth], { matter: "steel", at: [0, middle, 0] }),
        drawing: bladeOf(blade, bladeWidth, thickness),
      },
      ...handle.pieces,
    },
    components: handle.components,
    sites: {
      face: {
        at: [0, middle, edge],
        turn: OBJECT_TURNS.UPRIGHT_FACING_POS_Z,
        surface: { type: "span", length: blade },
        matter: "steel",
      },
      tip: {
        at: [0, difference<string>(length, bladeWidth), edge],
        turn: OBJECT_TURNS.UPRIGHT_FACING_POS_Z,
        surface: { type: "point" },
        matter: "steel",
      },
      ...handle.sites,
    },
  });
}

/** A wedge from the back to the edge, which curves round to the back over the blade's width. */
function bladeOf(
  blade: Measure,
  width: Measure,
  thickness: Measure,
): IObjectPart.IPiece["drawing"] {
  const back: Measure = scaled<string>(-0.5, width);
  const section = (y: Measure, edge: Measure): Sketch.ISection =>
    Sketch.section<string>(y, [
      { point: [scaled<string>(0.5, thickness), back], corner: true },
      { point: [0, edge], corner: true },
      { point: [scaled<string>(-0.5, thickness), back], corner: true },
    ]);
  const shoulder: Measure = difference<string>(scaled<string>(0.5, blade), width);
  return Sketch.loft<string>([
    section(scaled<string>(-0.5, blade), scaled<string>(0.5, width)),
    section(shoulder, scaled<string>(0.5, width)),
    ...Array.from({ length: ROUNDING }, (_, step) => {
      const turn: number = (90 * (step + 1)) / ROUNDING;
      return section(
        sum<string>(shoulder, product<string>({ function: "sin", of: turn }, width)),
        sum<string>(
          sum<string>(back, thickness),
          product<string>({ function: "cos", of: turn }, difference<string>(width, thickness)),
        ),
      );
    }),
  ]);
}
