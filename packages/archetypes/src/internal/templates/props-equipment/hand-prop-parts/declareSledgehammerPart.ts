import { SLEDGEHAMMER_REFERENCE } from "./SLEDGEHAMMER_REFERENCE";
import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeSledgehammer } from "../../../../templates/props/AutoMovieArchetypeSledgehammer";
import { MEASURE } from "../authored-measures/MEASURE";
import { HICKORY_HANDLE_DENSITY } from "../hand-tool-geometry/HICKORY_HANDLE_DENSITY";
import { SLEDGEHAMMER_COLORS } from "../hand-tool-geometry/SLEDGEHAMMER_COLORS";
import { SLEDGEHAMMER_FORMS } from "../hand-tool-geometry/SLEDGEHAMMER_FORMS";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { bodyGrip } from "../object-parts/bodyGrip";
import { boxPiece } from "../object-parts/boxPiece";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { rodPiece } from "../object-parts/rodPiece";
import { FITTING_DETAILS } from "../prop-detail/FITTING_DETAILS";
import { dressPieces } from "../stage-prop-parts/dressPieces";

type Measure = IObjectPart.Measure;

const { plus, less, times } = MEASURE;

/** Sections of a pick head from chisel edge to point. */
const ARMS = [
  [-1, 1],
  [-1, 0.7],
  [-1, 0.4],
  [-1, 0],
  [1, 0],
  [1, 0.4],
  [1, 0.7],
  [1, 1],
] as const;

const DEFAULTS = {
  sledgehammer: { head: 0.2, headWidth: 0.08, headHeight: 0.08, handleDiameter: 0.036 },
  pickaxe: { head: 0.56, headWidth: 0.04, headHeight: 0.08, handleDiameter: 0.036 },
} as const;

/** A two-handed sledgehammer or pickaxe standing on its head at the origin, handle up `+Y`. */
export function declareSledgehammerPart(
  params: AutoMovieArchetypeSledgehammer.IPartParams = {},
): IAutoMoviePartAssembly {
  const reference: typeof AutoMovieArchetypeSledgehammer.REFERENCE = SLEDGEHAMMER_REFERENCE;
  const kind: AutoMovieArchetypeSledgehammer.Kind = params.kind ?? "sledgehammer";
  const form = params.form ?? SLEDGEHAMMER_FORMS[kind];
  const pick: boolean = form.head === "pick";
  const base = DEFAULTS[kind];
  const ref = reference[kind];
  const colors = { ...SLEDGEHAMMER_COLORS, ...params.colors };

  const length: Measure = params.length ?? ref.length;
  const headLength: Measure = params.head ?? base.head;
  const headWidth: Measure = params.headWidth ?? base.headWidth;
  const headHeight: Measure = params.headHeight ?? base.headHeight;
  const handleDiameter: Measure = params.handleDiameter ?? base.handleDiameter;
  const droop: Measure = params.droop ?? times(0.42, headHeight);
  const eye: Measure = params.eye ?? times(0.12, headLength);
  const tipWidth: Measure = params.tipWidth ?? times(0.25, headWidth);
  const tipHeight: Measure = params.tipHeight ?? times(0.1, headHeight);

  const unchanged: boolean =
    params.length === undefined &&
    params.head === undefined &&
    params.headWidth === undefined &&
    params.headHeight === undefined &&
    params.handleDiameter === undefined &&
    (!pick || (
      params.droop === undefined &&
      params.eye === undefined &&
      params.tipWidth === undefined &&
      params.tipHeight === undefined
    )) &&
    params.form === undefined;
  const headKg: Measure | undefined = params.headMass ?? (unchanged ? ref.headMass : undefined);
  const kg: number | undefined = params.kg ?? (unchanged && params.headMass === undefined ? ref.mass : undefined);

  const toward = (from: Measure, to: Measure, out: number): Measure =>
    plus(times(less(1, out), from), times(out, to));

  const headPiece: IObjectPart.IPiece = pick
    ? {
        shape: {
          type: "loft",
          outer: ARMS.map(([side, out]) => {
            const z: Measure = times(times(0.5, side), toward(eye, headLength, out));
            const halfW: Measure = times(
              0.5,
              side > 0 ? toward(headWidth, tipWidth, out) : headWidth,
            );
            const halfH: Measure = times(0.5, toward(headHeight, tipHeight, out));
            const midY: Measure = less(times(0.5, headHeight), times(times(out, out), droop));
            const lo: Measure = less(midY, halfH);
            const hi: Measure = plus(midY, halfH);
            return [
              { x: times(-1, halfW), y: lo, z },
              { x: halfW, y: lo, z },
              { x: halfW, y: hi, z },
              { x: times(-1, halfW), y: hi, z },
            ];
          }),
        },
        matter: "steel",
        color: colors.head,
        ...(headKg !== undefined ? { kg: headKg } : {}),
      }
    : boxPiece([headWidth, headHeight, headLength], {
        matter: "steel",
        color: colors.head,
        at: [0, times(0.5, headHeight), 0],
        ...(headKg !== undefined ? { kg: headKg } : {}),
      });

  const handleLength: Measure = less(length, headHeight);
  const handleRadius: Measure = times(0.5, handleDiameter);
  const handleMidY: Measure = plus(headHeight, times(0.5, handleLength));

  return declareObjectPart({
    kg,
    pieces: dressPieces(
      {
        head: headPiece,
        handle: rodPiece(handleRadius, handleLength, {
          matter: "wood",
          kgPerM3: HICKORY_HANDLE_DENSITY,
          color: colors.handle,
          at: [0, handleMidY, 0],
        }),
      },
      FITTING_DETAILS.sledgehammer,
    ),
    sites: {
      face: {
        at: [
          0,
          pick ? less(times(0.5, headHeight), droop) : times(0.5, headHeight),
          times(0.5, headLength),
        ],
        turn: OBJECT_TURNS.UPRIGHT_FACING_POS_Z,
        surface: {
          type: "rectangle",
          width: pick ? tipHeight : headHeight,
          depth: pick ? tipWidth : headWidth,
        },
        matter: "steel",
      },
      grip: bodyGrip([0, handleMidY, 0], "y-z", handleLength, handleRadius, {
        matter: "wood",
      }),
    },
  });
}
