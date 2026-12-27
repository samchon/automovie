import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeScrewdriver } from "../../models/props/tool/AutoMovieArchetypeScrewdriver";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { boxPiece } from "../object-parts/boxPiece";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { ownSizes } from "../object-parts/ownSizes";
import { taperedDrawing } from "../object-parts/taperedDrawing";
import { tilted } from "../object-parts/tilted";
import { turnedPiece } from "../object-parts/turnedPiece";
import { buttHandle } from "./buttHandle";

type Measure = IObjectPart.Measure;

/** The figures of `BANDS` in metres and kilograms, with an estimated shank. */
const PRINTED = {
  length: 0.20955,
  blade: 0.1016,
  shankDiameter: 0.006,
  mass: 0.1134,
} as const;

/** The point, as estimated shares of the shank's diameter; its edge is a share of its thickness. */
const POINT = { length: 1, thickness: 0.25, edge: 0.6, width: { cross: 0.4, slot: 1 } } as const;

/** A screwdriver on its butt with the point at the top. */
export function declareScrewdriverPart(
  params: AutoMovieArchetypeScrewdriver.IPartParams,
  reference: typeof AutoMovieArchetypeScrewdriver.REFERENCE,
): IAutoMoviePartAssembly {
  const tip = params.tip ?? "cross";
  const { size, kg } = ownSizes({ ...PRINTED, ...reference }, params, [params.handle]);
  const { length, blade, shankDiameter } = size;
  const radius: Measure = scaled<string>(0.5, shankDiameter);
  const tipLength: Measure = params.tipLength ?? scaled<string>(POINT.length, shankDiameter);
  const thickness: Measure =
    params.tipThickness ?? scaled<string>(POINT.thickness, shankDiameter);
  const edge: Measure = params.tipEdge ?? scaled<string>(POINT.edge, thickness);
  const width: Measure = params.tipWidth ?? scaled<string>(POINT.width[tip], shankDiameter);
  const foot: Measure = difference<string>(length, blade);
  const half: Measure = scaled<string>(0.5, tipLength);
  const mean = (left: Measure, right: Measure): Measure =>
    scaled<string>(0.5, sum<string>(left, right));
  const flat = (turn: IObjectPart.Turn): IObjectPart.IPiece => ({
    // The box stands for the blade half way along it.
    ...boxPiece([mean(shankDiameter, width), tipLength, mean(thickness, edge)], {
      matter: "steel",
      at: [0, difference<string>(length, half), 0],
      turn,
    }),
    drawing: taperedDrawing([
      { y: scaled<string>(-1, half), width: shankDiameter, depth: thickness },
      { y: half, width, depth: edge },
    ]),
  });
  const handle = buttHandle(params.handle, {
    end: foot,
    radius: scaled<string>(0.5, size.gripDiameter),
    matter: "plastic",
    ...(params.gripLength !== undefined ? { gripLength: params.gripLength } : {}),
  });
  return declareObjectPart({
    kg,
    pieces: {
      shank: turnedPiece(
        [
          { y: 0, radius },
          { y: difference<string>(blade, tipLength), radius },
          // The core stays inside the blades.
          { y: blade, radius: scaled<string>(0.5, edge) },
        ],
        { matter: "steel", at: [0, foot, 0] },
      ),
      tip: flat(OBJECT_TURNS.IDENTITY),
      ...(tip === "cross" ? { tipAcross: flat(tilted("y", 90)) } : {}),
      ...handle.pieces,
    },
    components: handle.components,
    sites: {
      face: {
        at: [0, length, 0],
        surface: { type: "round", radius: scaled<string>(0.5, width) },
        holds: { turnY: { type: "open" } },
        matter: "steel",
      },
      ...handle.sites,
    },
  });
}
