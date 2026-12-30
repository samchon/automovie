import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeForestAxe } from "../../models/props/tool/AutoMovieArchetypeForestAxe";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { boxPiece } from "../object-parts/boxPiece";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { fitHandle } from "../object-parts/fitHandle";
import { ownSizes } from "../object-parts/ownSizes";
import { taperedDrawing } from "../object-parts/taperedDrawing";
import { shaftPiece } from "./shaftPiece";

type Measure = IObjectPart.Measure;

/**
 * The metric figures that the maker and the retailer of `BANDS` both print, metres and
 * kilograms. The handle's diameter is that of a hickory bar with the rest of the mass, and
 * the thickness of the bit is an estimate.
 */
const PRINTED = {
  length: 0.65,
  edge: 0.09,
  headLength: 0.163,
  headThickness: 0.026,
  bitThickness: 0.001,
  handleDiameter: 0.03,
  mass: 1.2,
} as const;

/** Mass of the printed head, kilograms. */
const HEAD: number = 0.9;

/** Where the cheeks end, of the head's length; an estimate. */
const CHEEKS: number = 0.35;

/** A forest axe on its head, the edge toward `+Z`. */
export function declareForestAxePart(
  params: AutoMovieArchetypeForestAxe.IPartParams,
  reference: typeof AutoMovieArchetypeForestAxe.REFERENCE,
): IAutoMoviePartAssembly {
  const { size, kg } = ownSizes({ ...PRINTED, ...reference }, params, [
    params.handle,
    params.headMass,
    params.bow,
    params.handleDensity,
  ]);
  const { length, edge, headLength, headThickness, bitThickness, pollInset } = size;
  const { kg: headKg } = ownSizes(
    {
      edge: PRINTED.edge,
      headLength: PRINTED.headLength,
      headThickness: PRINTED.headThickness,
      mass: HEAD,
    },
    {
      edge: params.edge,
      headLength: params.headLength,
      headThickness: params.headThickness,
      kg: params.headMass,
    },
  );
  const radius: Measure = scaled<string>(0.5, size.handleDiameter);
  const poll: Measure = scaled<string>(-1, sum<string>(radius, pollInset));
  const half: Measure = scaled<string>(0.5, headLength);
  const back: Measure = scaled<string>(-1, half);
  const cheeks: Measure = params.cheekLength ?? scaled<string>(CHEEKS, headLength);
  const shaft = shaftPiece(edge, length, radius, "wood");
  const span = difference<string>(length, edge);
  const bow = params.bow ?? 0;
  const middle = scaled<string>(0.5, sum<string>(length, edge));
  const handle = fitHandle(
    params.handle,
    { at: [0, edge, 0] },
    {
      pieces: {
        shaft: {
          ...(params.bow === undefined ? shaft.piece : {
            matter: "wood" as const,
            shape: {
              type: "path" as const,
              points: [
                { x: 0, y: edge, z: 0 },
                { x: 0, y: sum<string>(edge, scaled<string>(0.05, span)), z: 0 },
                { x: 0, y: middle, z: bow },
                { x: 0, y: sum<string>(edge, scaled<string>(0.95, span)), z: 0 },
                { x: 0, y: length, z: 0 },
              ],
              radius,
            },
          }),
          kgPerM3: params.handleDensity,
        },
      },
      sites: { grip: { ...shaft.grip, at: [0, middle, bow] } },
    },
  );
  return declareObjectPart({
    kg,
    pieces: {
      head: {
        // The box stands for the wedge that thins from the cheeks to the bit.
        ...boxPiece([headThickness, headLength, edge], {
          matter: "steel",
          at: [0, scaled<string>(0.5, edge), sum<string>(poll, half)],
          turn: OBJECT_TURNS.Y_TO_POS_Z,
        }),
        kg: headKg,
        drawing: taperedDrawing([
          { y: back, width: headThickness, depth: edge },
          { y: sum<string>(back, cheeks), width: headThickness, depth: edge },
          { y: half, width: bitThickness, depth: edge },
        ]),
      },
      ...handle.pieces,
    },
    components: handle.components,
    sites: {
      edge: {
        at: [0, scaled<string>(0.5, edge), sum<string>(poll, headLength)],
        turn: OBJECT_TURNS.UPRIGHT_FACING_POS_Z,
        surface: { type: "rectangle", width: edge, depth: bitThickness },
        matter: "steel",
      },
      ...handle.sites,
    },
  });
}
