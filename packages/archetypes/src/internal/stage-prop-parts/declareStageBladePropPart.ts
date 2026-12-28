import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeStageBladeProp } from "../../models/props/equipment/AutoMovieArchetypeStageBladeProp";
import { MEASURE } from "../authored-measures/MEASURE";
import { chamferedSection } from "../authored-measures/chamferedSection";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { ballPiece } from "../object-parts/ballPiece";
import { bodyGrip } from "../object-parts/bodyGrip";
import { boxPiece } from "../object-parts/boxPiece";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { product } from "../object-parts/product";
import { rodBetween } from "../object-parts/rodBetween";
import { rodPiece } from "../object-parts/rodPiece";
import { FITTING_DETAILS } from "../prop-detail/FITTING_DETAILS";
import { STAGE_BLADE_COLORS } from "../stage-prop-geometry/STAGE_BLADE_COLORS";
import { STAGE_BLADE_LENGTHS } from "../stage-prop-geometry/STAGE_BLADE_LENGTHS";
import { STAGE_BLADE_PROFILES } from "../stage-prop-geometry/STAGE_BLADE_PROFILES";
import { STAGE_FENCING_PROP_SABRE_EDGE } from "../stage-prop-geometry/STAGE_FENCING_PROP_SABRE_EDGE";
import { STAGE_LONGSWORD_SHARES } from "../stage-prop-geometry/STAGE_LONGSWORD_SHARES";
import { STAGE_PRACTICE_SWORD_PROP_EDGE } from "../stage-prop-geometry/STAGE_PRACTICE_SWORD_PROP_EDGE";
import { dressPieces } from "../stage-prop-parts/dressPieces";

type Measure = IObjectPart.Measure;

const { plus, less, times } = MEASURE;

const OCTAGON: number = 1 - Math.SQRT1_2;

const SHARES: Readonly<
  Record<
    AutoMovieArchetypeStageBladeProp.Kind,
    {
      readonly grip: number;
      readonly bladeW: number;
      readonly bladeT: number;
      readonly shoulderW: number;
      readonly shoulder: number;
      readonly tip: number;
      readonly guardW: number;
      readonly guardT: number;
      readonly edge?: number;
    }
  >
> = {
  foil: { grip: 0.17, bladeW: 0.022, bladeT: 0.022, shoulderW: 0.9, shoulder: 0.9, tip: 0.8, guardW: 0.092, guardT: 0.01 },
  epee: { grip: 0.17, bladeW: 0.034, bladeT: 0.034, shoulderW: 0.9, shoulder: 0.9, tip: 0.8, guardW: 0.146, guardT: 0.01 },
  sabre: {
    grip: 0.17,
    bladeW: 0.036,
    bladeT: 0.036 * 0.7,
    shoulderW: 0.9,
    shoulder: 0.9,
    tip: 0.8,
    guardW: 0.116,
    guardT: 0.01,
    edge: STAGE_FENCING_PROP_SABRE_EDGE[0],
  },
  shinai: {
    grip: 0.26,
    bladeW: 0.042,
    bladeT: 0.042,
    shoulderW: 0.9,
    shoulder: 0.9,
    tip: 0.86,
    guardW: 0.094,
    guardT: 0.012,
    edge: STAGE_PRACTICE_SWORD_PROP_EDGE[0],
  },
  longsword: {
    grip: STAGE_LONGSWORD_SHARES.gripLength,
    bladeW: STAGE_LONGSWORD_SHARES.bladeWidth,
    bladeT: STAGE_LONGSWORD_SHARES.bladeThickness,
    shoulderW: 0.85,
    shoulder: 0.92,
    tip: 0.5,
    guardW: 0.2,
    guardT: STAGE_LONGSWORD_SHARES.guardThickness,
  },
};

/** A padded stage blade (foil, epee, sabre, shinai or longsword) standing along `+Y`. */
export function declareStageBladePropPart(
  params: AutoMovieArchetypeStageBladeProp.IPartParams,
): IAutoMoviePartAssembly {
  const kind: AutoMovieArchetypeStageBladeProp.Kind = params.kind ?? "foil";
  const profile = { ...STAGE_BLADE_PROFILES[kind], ...params.form };
  const colors = { blade: profile.color, ...STAGE_BLADE_COLORS, ...params.colors };
  const s = SHARES[kind];

  const length: Measure = params.length ?? STAGE_BLADE_LENGTHS[kind];
  const gripLength: Measure = params.gripLength ?? times(s.grip, length);
  const gripDiameter: Measure = params.gripDiameter ?? {
    operator: "min",
    left: 0.032,
    right: times(0.042, length),
  };
  const bladeWidth: Measure = params.bladeWidth ?? times(s.bladeW, length);
  const bladeThickness: Measure = params.bladeThickness ?? times(s.bladeT, length);
  const shoulder: Measure = params.shoulder ?? times(s.shoulder, length);
  const shoulderWidth: Measure = params.shoulderWidth ?? times(s.shoulderW, bladeWidth);
  const tipDiameter: Measure = params.tipDiameter ?? times(s.tip, bladeWidth);
  const guardWidth: Measure = params.guardWidth ?? times(s.guardW, length);
  const guardThickness: Measure = params.guardThickness ?? times(s.guardT, length);
  const guardDepth: Measure = params.guardDepth ?? times(0.035, length);
  const edgeStart: Measure = params.edgeStart ?? times(s.edge ?? 0.3, length);
  const bowReach: Measure = params.bowReach ?? times(0.5, less(guardWidth, guardThickness));
  const bindingWidth: Measure = params.bindingWidth ?? times(0.03, length);
  const bindingDiameter: Measure = params.bindingDiameter ?? times(1.12, bladeWidth);

  const gripR: Measure = times(0.5, gripDiameter);
  const capR: Measure = times(0.5, tipDiameter);
  const rootY: Measure = profile.guard === "bell" ? gripLength : plus(gripLength, guardThickness);
  const section = (y: Measure, across: Measure) => {
    const through: Measure = { operator: "min", left: bladeThickness, right: across };
    return chamferedSection<string>(
      "xz",
      less(y, rootY),
      times(0.5, through),
      times(0.5, across),
      times(OCTAGON, through),
    );
  };

  const guardPiece: IObjectPart.IPiece =
    profile.guard === "bell"
      ? {
          shape: {
            type: "tube",
            stations: [
              {
                y: times(-1, guardDepth),
                outer: times(0.5, guardWidth),
                inner: less(times(0.5, guardWidth), guardThickness),
              },
              { y: 0, outer: plus(gripR, guardThickness), inner: gripR },
            ],
          },
          matter: "foam",
          volume: product<string>(Math.PI, guardWidth, guardThickness, guardDepth),
          color: colors.guard,
          at: [0, gripLength, 0],
        }
      : profile.guard === "disc"
        ? rodPiece(times(0.5, guardWidth), guardThickness, {
            matter: "foam",
            color: colors.guard,
            at: [0, plus(gripLength, times(0.5, guardThickness)), 0],
          })
        : boxPiece([guardThickness, guardThickness, guardWidth], {
            matter: "foam",
            color: colors.guard,
            at: [0, plus(gripLength, times(0.5, guardThickness)), 0],
          });

  const pieces: Record<string, IObjectPart.IPiece> = {
    grip: rodPiece(gripR, gripLength, {
      matter: "foam",
      color: colors.grip,
      at: [0, times(0.5, gripLength), 0],
    }),
    shaft: {
      shape: {
        type: "loft",
        outer: [
          section(rootY, bladeWidth),
          section(shoulder, shoulderWidth),
          section(less(length, capR), times(2, capR)),
        ],
      },
      matter: "foam",
      volume: product<string>(bladeWidth, bladeThickness, less(length, rootY)),
      color: colors.blade,
      at: [0, rootY, 0],
    },
    endCap: ballPiece(capR, {
      matter: "foam",
      color: colors.cap,
      at: [0, less(length, capR), 0],
    }),
    guard: guardPiece,
  };

  if (profile.bow) {
    const startY: Measure = profile.guard === "bell" ? less(gripLength, guardDepth) : gripLength;
    const barR: Measure = times(0.5, guardThickness);
    const knee: IObjectPart.Point = [0, times(0.5, startY), bowReach];
    pieces["guardBow"] = rodPiece(barR, times(0.5, startY), {
      matter: "foam",
      color: colors.guard,
      at: [0, times(0.75, startY), bowReach],
    });
    pieces["guardBowEnd"] = rodBetween(barR, knee, [0, barR, gripR], {
      matter: "foam",
      color: colors.guard,
    });
  }
  if (profile.binding) {
    pieces["binding"] = rodPiece(times(0.5, bindingDiameter), bindingWidth, {
      matter: "foam",
      color: colors.binding,
      at: [0, less(edgeStart, times(0.5, bindingWidth)), 0],
    });
  }

  return declareObjectPart({
    kg: params.kg ?? 0.2,
    pieces: dressPieces(pieces, FITTING_DETAILS.stageBladeProp),
    sites: {
      grip: bodyGrip([0, times(0.5, gripLength), 0], "y-z", gripLength, gripR, { matter: "foam" }),
      tip: {
        at: [0, length, 0],
        surface: { type: "round", radius: capR },
        matter: "foam",
      },
      ...(profile.cuts
        ? {
            edge: {
              at: [0, times(0.5, plus(edgeStart, length)), times(0.5, shoulderWidth)],
              turn: OBJECT_TURNS.UPRIGHT_FACING_POS_Z,
              surface: {
                type: "rectangle",
                width: less(length, edgeStart),
                depth: bladeThickness,
              },
              matter: "foam",
            },
          }
        : {}),
    },
  });
}
