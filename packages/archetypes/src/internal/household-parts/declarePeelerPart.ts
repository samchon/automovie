import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeKitchenUtensil } from "../../models/props/household/AutoMovieArchetypeKitchenUtensil";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { KITCHEN_UTENSIL_COLORS } from "../kitchen-utensil/KITCHEN_UTENSIL_COLORS";
import { carvedForm } from "../detail-forms/carvedForm";
import { BAR_LAYS } from "../object-parts/BAR_LAYS";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { bodyGrip } from "../object-parts/bodyGrip";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { ownSizes } from "../object-parts/ownSizes";
import { product } from "../object-parts/product";

type Measure = IObjectPart.Measure;

/** A Y-shaped peeler along `+Z`, its slotted blade across the ends of its two arms. */
export function declarePeelerPart(
  params: AutoMovieArchetypeKitchenUtensil.IPeelerPartParams,
  reference: (typeof AutoMovieArchetypeKitchenUtensil.REFERENCE)["peeler"],
): IAutoMoviePartAssembly {
  const colors = { ...KITCHEN_UTENSIL_COLORS, ...params.colors };
  const { size, kg } = ownSizes(reference, params, [
    params.armDiameter,
    params.bladeThickness,
    params.slotWidth,
    params.slotLength,
    params.bendPlace,
    params.endLength,
  ]);
  const { handleLength, handleDiameter, headLength, headWidth, bladeDepth } = size;
  const radius: Measure = scaled<string>(0.5, handleDiameter);
  const arm: Measure = scaled<string>(0.5, params.armDiameter ?? scaled<string>(0.36, handleDiameter));
  const thin: Measure = params.bladeThickness ?? scaled<string>(0.08, bladeDepth);
  const slotWidth: Measure = params.slotWidth ?? scaled<string>(0.3, bladeDepth);
  const slotLength: Measure = params.slotLength ?? scaled<string>(0.8, headWidth);
  const straight: Measure = params.bendPlace ?? scaled<string>(0.55, headLength);
  const half: Measure = scaled<string>(0.5, headWidth);
  const end: Measure = sum<string>(handleLength, headLength);
  const swivels: { readonly on?: string } = params.swivel !== undefined ? { on: "swivel" } : {};
  const rectangle = (long: Measure, wide: Measure) =>
    ([[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5]] as const).map(([x, y]) => ({
      x: scaled<string>(x, long),
      y: scaled<string>(y, wide),
    }));
  const side = (share: 1 | -1): IObjectPart.IPiece => ({
    matter: "steel",
    color: colors.steel,
    at: [0, radius, handleLength],
    shape: {
      type: "path",
      radius: arm,
      round: true,
      points: [
        { x: 0, y: 0, z: 0 },
        { x: scaled<string>(share, half), y: 0, z: straight },
        { x: scaled<string>(share, half), y: 0, z: headLength },
      ],
    },
    // The slope is taken by its way across and its way ahead in the share of the mass.
    volume: product<string>(Math.PI, arm, arm, sum<string>(headLength, scaled<string>(0.5, half))),
  });
  return declareObjectPart({
    kg,
    pieces: {
      handle: {
        matter: "plastic",
        color: colors.handle,
        at: [0, radius, 0],
        shape: {
          type: "oval",
          across: radius,
          along: radius,
          from: { part: null, offset: { z: radius } },
          to: { part: null, offset: { z: handleLength } },
          start: radius,
          end: params.endLength ?? scaled<string>(0.25, handleDiameter),
        },
        volume: product<string>(Math.PI, radius, radius, handleLength),
        drawing: carvedForm("z", [
          [0, 0.72, 0.72],
          [0.08, 0.96, 0.96],
          [0.5, 1, 1],
          [0.92, 0.96, 0.96],
          [1, 0.8, 0.8],
        ]),
      },
      armLeft: side(1),
      armRight: side(-1),
      blade: {
        matter: "steel",
        color: colors.blade,
        ...swivels,
        at: [0, radius, end],
        shape: {
          type: "extrusion",
          outer: rectangle(headWidth, bladeDepth),
          holes: [rectangle(slotLength, slotWidth)],
          depth: thin,
        },
        volume: product<string>(
          thin,
          difference<string>(
            product<string>(headWidth, bladeDepth),
            product<string>(slotLength, slotWidth),
          ),
        ),
      },
    },
    ...(params.swivel !== undefined
      ? {
          moves: {
            swivel: {
              type: "hinge" as const,
              range: [-params.swivel, params.swivel] as const,
              at: [0, radius, end] as const,
              turn: OBJECT_TURNS.Y_TO_POS_X_ROLL,
            },
          },
        }
      : {}),
    sites: {
      grip: bodyGrip([0, radius, scaled<string>(0.5, handleLength)], "z+y", handleLength, radius, {
        matter: "plastic",
      }),
      bladeEdge: {
        at: [0, radius, sum<string>(end, scaled<string>(0.5, thin))],
        turn: BAR_LAYS["x+z"].site,
        surface: { type: "span", length: slotLength },
        matter: "steel",
        ...swivels,
      },
    },
  });
}
