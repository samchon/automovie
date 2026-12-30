import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeCloth } from "../../models/props/household/AutoMovieArchetypeCloth";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { APPARATUS_DRESSES } from "../detail-forms/APPARATUS_DRESSES";
import { ROUND_DRESSES } from "../detail-forms/ROUND_DRESSES";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { bodyGrip } from "../object-parts/bodyGrip";
import { boxPiece } from "../object-parts/boxPiece";
import { declareLoosePart } from "../object-parts/declareLoosePart";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { ownSizes } from "../object-parts/ownSizes";
import { product } from "../object-parts/product";
import { rodPiece } from "../object-parts/rodPiece";
import { CLOTH_COLORS } from "../textile-geometry/CLOTH_COLORS";
import { clothPinch } from "./clothPinch";
import { flatPanel } from "./flatPanel";
import { limpSheet } from "./limpSheet";

type Measure = IObjectPart.Measure;

/** Density of a light flagstaff of ash or pine, kilograms per cubic metre, by the reference one. */
const STAFF: number = 600;

/** A towel or a sheet that lies flat and loose, or a flag on its staff. */
export function declareClothPart(
  params: AutoMovieArchetypeCloth.IPartParams,
  reference: typeof AutoMovieArchetypeCloth.REFERENCE,
  colors: typeof AutoMovieArchetypeCloth.COLORS,
): IAutoMoviePartAssembly {
  if (params.model === "flag") return flag(params, reference.flag, { ...colors, ...params.colors });
  const { model = "towel" } = params;
  const own = reference[model];
  const width: Measure = params.width ?? own.width;
  const length: Measure = params.length ?? own.length;
  const thickness: Measure = params.thickness ?? own.thickness;
  const corner = (x: 1 | -1, z: 1 | -1): Omit<IObjectPart.ISite, "on"> =>
    clothPinch(
      [scaled<string>(scaled<never>(0.5, x), width), scaled<string>(0.5, thickness), scaled<string>(scaled<never>(0.5, z), length)],
      thickness,
    );
  return declareLoosePart({
    ...flatPanel([width, thickness, length], params.arealMass ?? own.arealMass),
    ...limpSheet(params.sheet),
    color: params.color ?? CLOTH_COLORS[model],
    drawing: APPARATUS_DRESSES.matY,
    sites: {
      frontLeftCorner: corner(1, 1),
      frontRightCorner: corner(-1, 1),
      backLeftCorner: corner(1, -1),
      backRightCorner: corner(-1, -1),
    },
  });
}

/** A panel that is sewn to its staff from the top down. */
function flag(
  params: AutoMovieArchetypeCloth.IFlagPartParams,
  reference: (typeof AutoMovieArchetypeCloth.REFERENCE)["flag"],
  colors: Readonly<Record<AutoMovieArchetypeCloth.Colored, string>>,
): IAutoMoviePartAssembly {
  const hoist: Measure = params.width ?? reference.width;
  const fly: Measure = params.length ?? reference.length;
  const thickness: Measure = params.thickness ?? reference.thickness;
  const { size, kg } = ownSizes(
    {
      staffLength: reference.staffLength,
      staffDiameter: reference.staffDiameter,
      mass: reference.staffMass,
    },
    { staffLength: params.staffLength, staffDiameter: params.staffDiameter, kg: params.staffMass },
  );
  const { staffLength: tall, staffDiameter } = size;
  const radius: Measure = scaled<string>(0.5, staffDiameter);
  const clear: Measure = difference<string>(tall, hoist);
  const seam: Measure = scaled<string>(-0.5, fly);
  /** A place of the seam: how far up from the middle of the hoist it lies, of the hoist. */
  const sewn = (up: number): { readonly own: IObjectPart.Point; readonly at: IObjectPart.Point } => ({
    own: [scaled<string>(up, hoist), 0, seam],
    at: [radius, difference<string>(tall, scaled<string>(difference<never>(0.5, up), hoist)), 0],
  });
  const middle = sewn(0);
  return declareObjectPart({
    pieces: {
      staff: rodPiece(radius, tall, {
        matter: "wood",
        kgPerM3: STAFF,
        kg,
        color: colors.staff,
        at: [0, scaled<string>(0.5, tall), 0],
        drawing: ROUND_DRESSES.bar,
      }),
      panel: {
        ...boxPiece([hoist, thickness, fly], { matter: "fabric" }),
        ...limpSheet(params.sheet),
        kg: product<string>(params.arealMass ?? reference.arealMass, hoist, fly),
        color: colors.cloth,
        ...(params.sheet === undefined ? { drawing: APPARATUS_DRESSES.matY } : {}),
        at: middle.at,
        mount: middle.own,
        turn: OBJECT_TURNS.UPRIGHT_FACING_POS_Z,
        // A stiff panel needs no more than one place.
        ...(params.sheet !== undefined
          ? { pins: { head: sewn(0.5), upper: sewn(0.25), lower: sewn(-0.25), foot: sewn(-0.5) } }
          : {}),
        sites: {
          hoist: {
            at: [0, scaled<string>(-0.5, thickness), seam],
            turn: OBJECT_TURNS.Y_TO_NEG_Y,
            surface: { type: "rectangle", width: hoist, depth: staffDiameter },
            matter: "fabric",
          },
        },
      },
    },
    sites: {
      grip: bodyGrip([0, scaled<string>(0.5, clear), 0], "y+z", clear, radius, { matter: "wood" }),
    },
  });
}
