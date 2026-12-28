import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypePolearm } from "../../models/weapons/AutoMovieArchetypePolearm";
import { MEASURE } from "../authored-measures/MEASURE";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { bodyGrip } from "../object-parts/bodyGrip";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { fitHandle } from "../object-parts/fitHandle";
import { ownSizes } from "../object-parts/ownSizes";
import { turnedPiece } from "../object-parts/turnedPiece";
import { POLEARM_DRESS } from "../stage-prop-geometry/POLEARM_DRESS";
import { POLEARM_LANCE } from "../stage-prop-geometry/POLEARM_LANCE";
import { POLEARM_MODELS } from "../stage-prop-geometry/POLEARM_MODELS";
import { dressPieces } from "../stage-prop-parts/dressPieces";
import { polearmHead } from "./polearmHead";

type Polearm = typeof AutoMovieArchetypePolearm;
type Measure = IObjectPart.Measure;

const { less, times, least } = MEASURE;

/** A shaft up `+Y` from its butt at the origin, with a steel head on a spear and on a lance. */
export function declarePolearmPart(
  params: AutoMovieArchetypePolearm.IPartParams,
  reference: Polearm["REFERENCE"],
): IAutoMoviePartAssembly {
  if (params.kind === "staff") {
    const { size, kg } = ownSizes(reference.staff, params, [params.handle]);
    const { pieces, components, sites } = shaftPieces(params, size, false);
    const end: IObjectPart.ISite = {
      at: [0, size.length, 0],
      surface: { type: "point" },
      matter: "wood",
    };
    return declareObjectPart({
      ...(kg !== undefined ? { kg } : {}),
      pieces,
      components,
      sites: { ...sites, tip: end, point: end },
    });
  }
  const { size, own, changed } = headSizes(params, reference);
  const lance: boolean = params.kind === "lance";
  // A lance's shaft is what its head leaves of the whole.
  const { length, diameter } = {
    length: params.length ?? (lance ? less(POLEARM_LANCE.length, size.headLength) : reference.spear.length),
    diameter: params.diameter ?? reference[lance ? "lance" : "spear"].diameter,
  };
  const altered: boolean =
    changed || [params.length, params.diameter, params.handle].some((own) => own !== undefined);
  const shaft = shaftPieces(params, { length, diameter }, lance);
  const head = polearmHead(length, { ...size, diameter }, own);
  // The one record of a whole weapon with its sizes is the lance's.
  const kg: number | undefined =
    params.kg ?? (lance && !altered ? POLEARM_LANCE.mass : undefined);
  return declareObjectPart({
    ...(kg !== undefined ? { kg } : {}),
    pieces: { ...shaft.pieces, ...(params.head === undefined ? head.pieces : {}) },
    components: {
      ...shaft.components,
      ...(params.head !== undefined
        ? {
            head: {
              part: params.head,
              at: [0, length, 0],
              sites: Object.fromEntries(Object.keys(head.sites).map((name) => [name, name])),
            },
          }
        : {}),
    },
    sites: { ...shaft.sites, ...(params.head === undefined ? head.sites : {}) },
  });
}

/** The shaft with the places of the hands, or the part that its author supplies. */
function shaftPieces(
  params: AutoMovieArchetypePolearm.IShaftPartParams,
  size: Readonly<Record<"length" | "diameter", Measure>>,
  gripped: boolean,
): Required<Pick<IObjectPart, "pieces" | "components" | "sites">> {
  const { length, diameter } = size;
  const radius: Measure = times(0.5, diameter);
  const held = (middle: Measure, run: Measure): IObjectPart.ISite => ({
    ...bodyGrip([0, middle, 0], "y-z", run, radius, { matter: "wood" }),
    holds: { turnX: { type: "open" } },
  });
  const { gripHeight = times(0.5, length) } = params;
  const own: boolean =
    gripped || params.gripHeight !== undefined || params.gripLength !== undefined;
  return fitHandle(
    params.handle,
    { at: [0, length, 0], turn: OBJECT_TURNS.Y_TO_NEG_Y },
    {
      pieces: dressPieces(
        {
          shaft: turnedPiece(
            [
              { y: 0, radius },
              { y: length, radius },
            ],
            { matter: "wood" },
          ),
        },
        POLEARM_DRESS,
      ),
      sites: {
        shaftGrip: held(times(0.5, length), length),
        butt: {
          turn: OBJECT_TURNS.Y_TO_NEG_Y,
          surface: { type: "round", radius },
          matter: "wood",
        },
        ...(own
          ? {
              grip: held(
                gripHeight,
                // The hand has all of the shaft that is free about that place.
                params.gripLength ?? times(2, least(gripHeight, less(length, gripHeight))),
              ),
            }
          : {}),
      },
    },
  );
}

/** The sizes of a head, its own mass, and whether its author changed any of them. */
function headSizes(
  params: AutoMovieArchetypePolearm.ISpearPartParams | AutoMovieArchetypePolearm.ILancePartParams,
  reference: Polearm["REFERENCE"],
): {
  readonly size: Readonly<Record<AutoMovieArchetypePolearm.HeadPartSize, Measure>>;
  readonly own: { readonly kg: Measure | undefined; readonly socketShare: Measure };
  readonly changed: boolean;
} {
  const read: Readonly<Record<"headLength" | "headWidth" | "headMass", number>> =
    params.kind === "lance" ? reference.lance : POLEARM_MODELS.spear[params.model ?? "met1989"];
  const { headLength = read.headLength, headWidth = read.headWidth } = params;
  const changed: boolean = [
    params.head,
    params.headLength,
    params.headWidth,
    params.headThickness,
    params.socketLength,
    params.neckWidth,
    params.bladeWidest,
    params.pointWidth,
  ].some((own) => own !== undefined);
  return {
    size: {
      headLength,
      headWidth,
      // How a head's shape follows its length and width; every share is an estimate.
      headThickness: params.headThickness ?? times(0.25, headWidth),
      socketLength: params.socketLength ?? times(0.3, headLength),
      neckWidth: params.neckWidth ?? times(0.4, headWidth),
      bladeWidest: params.bladeWidest ?? times(0.45, headLength),
      pointWidth: params.pointWidth ?? reference.pointWidth,
    },
    own: {
      kg: params.headMass ?? (changed ? undefined : read.headMass),
      socketShare: params.socketShare ?? reference.socketShare,
    },
    changed: changed || params.headMass !== undefined,
  };
}
