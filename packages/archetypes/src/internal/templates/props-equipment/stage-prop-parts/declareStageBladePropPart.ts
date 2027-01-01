import { STAGE_BLADE_PROP_REFERENCE } from "./STAGE_BLADE_PROP_REFERENCE";
import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeStageBladeProp } from "../../../../templates/props/AutoMovieArchetypeStageBladeProp";
import { MEASURE } from "../authored-measures/MEASURE";
import { chamferedSection } from "../authored-measures/chamferedSection";
import { quantity } from "../authored-measures/quantity";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { ballPiece } from "../object-parts/ballPiece";
import { bodyGrip } from "../object-parts/bodyGrip";
import { boxPiece } from "../object-parts/boxPiece";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { rodBetween } from "../object-parts/rodBetween";
import { rodPiece } from "../object-parts/rodPiece";
import { AutoMovieArchetypePart } from "../../../../primitives/assembly/AutoMovieArchetypePart";
import { forwarded } from "../part-templates/mechanism/forwarded";
import { FITTING_DETAILS } from "../prop-detail/FITTING_DETAILS";
import { STAGE_BLADE_COLORS } from "../stage-prop-geometry/STAGE_BLADE_COLORS";
import { STAGE_BLADE_PROFILES } from "../stage-prop-geometry/STAGE_BLADE_PROFILES";
import { stageBladeDraw } from "../stage-prop-geometry/stageBladeDraw";
import { dressPieces } from "../stage-prop-parts/dressPieces";

type Measure = IObjectPart.Measure;

const { plus, less, times } = MEASURE;

const OCTAGON = less(1, Math.SQRT1_2);

/** A padded stage blade (foil, epee, sabre, shinai or longsword) standing along `+Y`. */
export function declareStageBladePropPart(
  params: AutoMovieArchetypeStageBladeProp.IPartParams = {},
): IAutoMoviePartAssembly {
  const reference: typeof AutoMovieArchetypeStageBladeProp.REFERENCE = STAGE_BLADE_PROP_REFERENCE;
  const kind: AutoMovieArchetypeStageBladeProp.Kind = params.kind ?? "foil";
  const profile = { ...STAGE_BLADE_PROFILES[kind], ...params.form };
  const colors = { blade: profile.color, ...STAGE_BLADE_COLORS, ...params.colors };
  const draw = stageBladeDraw(kind, profile);
  const names = Object.keys(draw.laws) as Exclude<AutoMovieArchetypeStageBladeProp.Dimension, "mass">[];
  const bindings = {
    length: params.length ?? reference[kind].length,
    ...Object.fromEntries(names.flatMap((key) =>
      params[key] === undefined ? [] : [[key, params[key]]],
    )),
  };
  const unchanged = params.length === undefined &&
    params.form?.guard === undefined && params.form?.bow === undefined &&
    params.form?.binding === undefined &&
    names.every((name) => params[name] === undefined);

  const length = quantity("length");
  const gripLength = quantity("gripLength");
  const gripDiameter = quantity("gripDiameter");
  const bladeWidth = quantity("bladeWidth");
  const bladeThickness = quantity("bladeThickness");
  const shoulder = quantity("shoulder");
  const shoulderWidth = quantity("shoulderWidth");
  const tipDiameter = quantity("tipDiameter");
  const guardWidth = quantity("guardWidth");
  const guardThickness = quantity("guardThickness");
  const guardDepth = quantity("guardDepth");
  const edgeStart = quantity("edgeStart");
  const bowReach = quantity("bowReach");
  const bindingWidth = quantity("bindingWidth");
  const bindingDiameter = quantity("bindingDiameter");

  const gripR: Measure = times(0.5, gripDiameter);
  const capR: Measure = times(0.5, tipDiameter);
  const rootY: Measure = profile.guard === "bell" ? gripLength : plus(gripLength, guardThickness);
  const section = (y: Measure, across: Measure) => {
    const through: Measure = { operator: "min", left: bladeThickness, right: across };
    if (kind !== "sabre" && kind !== "longsword")
      return {
        y: less(y, rootY),
        radius: { x: times(0.5, through), z: times(0.5, across) },
      };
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
      color: colors.blade,
      at: [0, rootY, 0],
      sites: profile.cuts ? {
        edge: {
          at: [0, less(times(0.5, plus(edgeStart, length)), rootY), bladeWidth],
          project: { type: "enter", toward: [0, 0, -1] },
          turn: OBJECT_TURNS.UPRIGHT_FACING_POS_Z,
          surface: {
            type: "rectangle",
            width: less(length, edgeStart),
            depth: bladeThickness,
          },
          matter: "foam",
        },
      } : undefined,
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

  const prop = declareObjectPart({
    kg: params.kg ?? (unchanged ? reference[kind].mass : undefined),
    pieces: dressPieces(pieces, FITTING_DETAILS.stageBladeProp),
    sites: {
      grip: bodyGrip([0, times(0.5, gripLength), 0], "y-z", gripLength, gripR, { matter: "foam" }),
      tip: {
        at: [0, length, 0],
        surface: { type: "round", radius: capR },
        matter: "foam",
      },
    },
  });
  return AutoMovieArchetypePart.assemble({
    base: "drawn",
    uses: { drawn: AutoMovieArchetypePart.use(prop, { draw, bindings }) },
    joins: {},
    ...forwarded("drawn", prop),
  });
}
