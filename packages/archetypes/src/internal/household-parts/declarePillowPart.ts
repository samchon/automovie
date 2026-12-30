import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypePillow } from "../../models/props/household/AutoMovieArchetypePillow";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { APPARATUS_DRESSES } from "../detail-forms/APPARATUS_DRESSES";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { declareLoosePart } from "../object-parts/declareLoosePart";
import { ownSizes } from "../object-parts/ownSizes";
import { PILLOW_LOOKS } from "../pillow/PILLOW_LOOKS";

type Measure = IObjectPart.Measure;

/** Densities of a stuffed cover, kilograms per cubic metre, by the reference ones. */
const FILLED: Readonly<Record<AutoMovieArchetypePillow.Kind, number>> = {
  bed: 43.6,
  throwCushion: 32.6,
};

/** A stuffed pillow that lies on its broad face. */
export function declarePillowPart(
  params: AutoMovieArchetypePillow.IPartParams,
  reference: typeof AutoMovieArchetypePillow.REFERENCE,
  stock: AutoMovieArchetypePillow.IBuild,
): IAutoMoviePartAssembly {
  const { kind = "bed" } = params;
  const { size, kg } = ownSizes(reference[kind], params, [params.build?.swelling]);
  const { width, length, thickness, seam } = size;
  const { swelling, corner } = { ...stock, ...params.build };
  const middle: Measure = scaled<string>(0.5, thickness);
  const face = (side: 1 | -1): Omit<IObjectPart.ISite, "on"> => ({
    at: [0, side === 1 ? thickness : 0, 0],
    ...(side === 1 ? {} : { turn: OBJECT_TURNS.Y_TO_NEG_Y }),
    surface: {
      type: "rectangle",
      width: scaled<string>(0.5, width),
      depth: scaled<string>(0.5, length),
    },
    matter: "fabric",
  });
  // The filling gives way between the fingers, so they close on little more than the seam.
  const pinched = (side: 1 | -1): Omit<IObjectPart.ISite, "on"> => ({
    at: [scaled<string>(scaled<never>(side, corner), width), middle, scaled<string>(corner, length)],
    turns: [{ axis: "y", degrees: scaled<string>(45, side) }, { axis: "x", degrees: 90 }],
    surface: {
      type: "span",
      length: scaled<string>(difference<never>(0.5, corner), sum<string>(width, length)),
      radius: scaled<string>(0.5, seam),
    },
    matter: "fabric",
  });
  return declareLoosePart({
    shape: swollen(size, swelling),
    matter: "fabric",
    kgPerM3: FILLED[kind],
    ...(kg !== undefined ? { kg } : {}),
    ...(params.squeeze !== undefined ? { yields: params.squeeze } : {}),
    color: params.color ?? PILLOW_LOOKS[kind].color,
    drawing: APPARATUS_DRESSES.cushionY,
    sites: {
      restFace: face(1),
      centerHug: face(-1),
      leftCornerGrip: pinched(1),
      rightCornerGrip: pinched(-1),
    },
  });
}

/** A cover whose two broad faces swell from the seam round its sides to the full thickness. */
function swollen(
  size: Readonly<Record<"width" | "length" | "thickness" | "seam", Measure>>,
  { rows, side: kept }: AutoMovieArchetypePillow.ISwelling,
): IObjectPart.IPiece["shape"] {
  const { width, length, thickness, seam } = size;
  type Row = { readonly at: IAutoMovieModelDeclaration.IExpression<never>; readonly rise: number };
  const whole: readonly Row[] = [
    ...rows.slice(1).map(({ at, rise }) => ({ at: scaled<never>(-1, at), rise })).reverse(),
    ...rows,
  ];
  return {
    type: "loft",
    outer: whole.map((across) => {
      const full = sum<never>(kept, scaled<never>(difference<never>(1, kept), across.rise));
      const edge = (side: 1 | -1) =>
        ({ at, rise }: Row) => ({
          x: scaled<string>(scaled<never>(0.5, across.at), width),
          y: sum<string>(
            scaled<string>(scaled<never>(0.5, sum<never>(1, scaled<never>(scaled<never>(side, full), rise))), thickness),
            scaled<string>(scaled<never>(scaled<never>(0.5, side), difference<never>(1, scaled<never>(full, rise))), seam),
          ),
          z: scaled<string>(scaled<never>(0.5, at), length),
        });
      return [...whole.map(edge(-1)), ...whole.map(edge(1)).reverse()];
    }),
  };
}
