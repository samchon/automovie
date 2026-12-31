import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeHoseLine } from "../../../../../templates/props/AutoMovieArchetypeHoseLine";
import { scaled } from "../authored-measures/scaled";
import { MEASURE } from "../authored-measures/MEASURE";
import { HOSE_LINE_DRESS } from "../handheld-accessories/HOSE_LINE_DRESS";
import { HOSE_LINE_SIZE } from "../handheld-accessories/HOSE_LINE_SIZE";
import { hoseNozzleForm } from "../handheld-accessories/hoseNozzleForm";
import { HOSE_LINE_COLORS } from "../handheld-accessories/HOSE_LINE_COLORS";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { ballPiece } from "../object-parts/ballPiece";
import { bodyGrip } from "../object-parts/bodyGrip";
import { boxPiece } from "../object-parts/boxPiece";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { ownSizes } from "../object-parts/ownSizes";
import { rodPiece } from "../object-parts/rodPiece";
import { tilted } from "../object-parts/tilted";
import { turnedPiece } from "../object-parts/turnedPiece";
import { spanning } from "../part-templates/mechanism/spanning";
import { dressPieces } from "../stage-prop-parts/dressPieces";

type Measure = IObjectPart.Measure;

const { plus, less, times } = MEASURE;

/**
 * Density of the hose's wall together with the water in its bore, kg/m³. With it the
 * estimated line has its mass.
 */
const CHARGED: number = 3054;

/**
 * A straight run of charged hose along `+Z` from its tail at the origin to the tip of its
 * nozzle. The run behind the coupling bends about the vertical and then about the level across,
 * and the shut bail leans forward by half its swing.
 */
export function declareHoseLinePart(
  params: AutoMovieArchetypeHoseLine.IPartParams,
): IAutoMoviePartAssembly {
  const colors = { ...HOSE_LINE_COLORS, ...params.colors };
  const { size, kg } = ownSizes(HOSE_LINE_SIZE, params);
  const { length, nozzle, hold, bailWidth, bailReach, bailThickness, flex, bail } = size;
  const outer: Measure = times(0.5, size.outer);
  const bore: Measure = times(0.5, size.bore);
  const body: Measure = times(0.5, size.nozzleDiameter);
  const outlet: Measure = times(0.5, size.outlet);
  const bar: Measure = times(0.5, bailThickness);
  const start: Measure = less(length, nozzle);
  const bend: Measure = less(start, size.coupling);
  const hinge: Measure = less(length, size.bailSetback);
  const lean: Measure = times(0.5, bail);
  const tilt = tilted("x", lean);
  const rubber = { matter: "rubber", color: colors.hose } as const;
  const metal = { matter: "aluminium", color: colors.fittings } as const;
  const lengthwise = OBJECT_TURNS.Y_TO_POS_Z;
  const swinging = { ...metal, on: "bail" } as const;
  const arm = (sign: 1 | -1): IObjectPart.IPiece => {
    const x: Measure = times(scaled<never>(0.5, sign), bailWidth);
    return rodPiece(bar, bailReach, {
      ...swinging,
      at: [x, 0, hinge],
      turn: tilt,
      mount: [0, times(-0.5, bailReach), 0],
    });
  };
  const moving: string | undefined = params.matter === undefined ? "flexPitch" : undefined;
  const run = bodyGrip([0, 0, times(0.5, bend)], "z+y", bend, outer, rubber);
  const backup = bodyGrip([0, 0, less(start, size.spacing)], "z+y", size.backup, outer, rubber);
  const line: Record<string, IObjectPart.IPiece> = params.matter === undefined
    ? {
        hose: rodPiece(outer, bend, {
          ...rubber,
          kgPerM3: CHARGED,
          bore,
          at: [0, 0, times(0.5, bend)],
          turn: lengthwise,
          on: moving,
        }),
        knuckle: ballPiece(outer, { ...rubber, at: [0, 0, bend], on: "flex" }),
      }
    : {
        hose: {
          ...rubber,
          kgPerM3: CHARGED,
          shape: {
            ...spanning([0, 0, 0], [0, 0, bend]),
            wall: { from: { outer, inner: bore }, to: { outer, inner: bore } },
          },
          mount: [0, 0, bend],
          at: [0, 0, bend],
          sites: { run, backup },
          yields: { type: "cord", matter: params.matter },
        },
      };
  return declareObjectPart({
    kg,
    pieces: dressPieces(
      {
        ...line,
        lead: rodPiece(outer, size.coupling, {
          ...metal,
          bore,
          at: [0, 0, times(0.5, plus(bend, start))],
          turn: lengthwise,
        }),
        nozzle: {
          // The bore narrows to the outlet through the nozzle.
          ...turnedPiece(
            [
              { y: 0, radius: body, bore },
              { y: nozzle, radius: body, bore: outlet },
            ],
            { ...metal, color: colors.nozzle, at: [0, 0, start], turn: lengthwise },
          ),
          drawing: hoseNozzleForm({ length: nozzle, outer: body, bore, outlet }),
        },
        bailAxle: rodPiece(bar, bailWidth, {
          ...metal,
          at: [0, 0, hinge],
          turn: OBJECT_TURNS.Y_TO_POS_X_ROLL,
        }),
        "bailArm-left": arm(1),
        "bailArm-right": arm(-1),
        bailBar: boxPiece([bailWidth, bailThickness, bailThickness], {
          ...swinging,
          at: [0, 0, hinge],
          turn: tilt,
          mount: [0, times(-1, bailReach), 0],
          sites: { bailTip: bodyGrip([0, 0, 0], "x+y", bailWidth, bar, metal) },
        }),
      },
      HOSE_LINE_DRESS,
    ),
    moves: {
      ...(params.matter === undefined ? {
        flex: { type: "hinge", range: [times(-1, flex), flex], at: [0, 0, bend] },
        flexPitch: {
          type: "hinge",
          range: [times(-1, flex), flex],
          at: [0, 0, bend],
          turn: OBJECT_TURNS.Y_TO_POS_X,
          on: "flex",
        },
      } : {}),
      // Back over the top toward the operator.
      bail: {
        type: "hinge",
        range: [0, bail],
        at: [0, 0, hinge],
        turn: OBJECT_TURNS.Y_TO_NEG_X,
      },
    },
    sites: {
      nozzle: bodyGrip([0, 0, plus(start, times(0.5, hold))], "z+y", hold, body, metal),
      ...(params.matter === undefined ? {
        run: { ...run, on: moving },
        backup: { ...backup, on: moving },
      } : {}),
      coupling: {
        at: [0, 0, bend],
        turn: OBJECT_TURNS.Y_TO_NEG_Z,
        surface: { type: "round", radius: bore },
      },
      tip: {
        at: [0, 0, length],
        turn: lengthwise,
        surface: { type: "round", radius: outlet },
      },
    },
    // Where the next length of hose or the pump is coupled on.
    ports: { tail: { turn: OBJECT_TURNS.Y_TO_NEG_Z, on: moving } },
  });
}
