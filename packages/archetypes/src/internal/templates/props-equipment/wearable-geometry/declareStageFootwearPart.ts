import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeStageFootwear } from "../../../../templates/props/AutoMovieArchetypeStageFootwear";
import { MEASURE } from "../authored-measures/MEASURE";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { boxPiece } from "../object-parts/boxPiece";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { ownSizes } from "../object-parts/ownSizes";
import { rodBetween } from "../object-parts/rodBetween";
import { rodPiece } from "../object-parts/rodPiece";
import { tilted } from "../object-parts/tilted";
import { FITTING_DETAILS } from "../prop-detail/FITTING_DETAILS";
import { dressPieces } from "../stage-prop-parts/dressPieces";
import { STAGE_FOOTWEAR_COLORS } from "./STAGE_FOOTWEAR_COLORS";
import { STAGE_FOOTWEAR_REFERENCE } from "./STAGE_FOOTWEAR_REFERENCE";

type Measure = IObjectPart.Measure;

const { plus, less, times } = MEASURE;

/** An open stage shoe or ankle sock resting on its sole at `y = 0`, toe toward `+Z`. */
export function declareStageFootwearPart(
  params: AutoMovieArchetypeStageFootwear.IPartParams = {},
): IAutoMoviePartAssembly {
  const kind: AutoMovieArchetypeStageFootwear.Kind = params.kind ?? "shoe";
  const { size, kg } = ownSizes(
    {
      ...STAGE_FOOTWEAR_REFERENCE[kind],
      length: 0.285,
      width: 0.135,
      height: 0.06,
      mass: kind === "shoe" ? 0.24 : 0.06,
    },
    params,
    [params.toeDepth],
  );
  const colors = { ...STAGE_FOOTWEAR_COLORS[kind], ...params.colors };
  const {
    length,
    width,
    height,
    wall,
    soleThickness: sole,
    heelSeat: seat,
    pullRise,
    pullBack,
    pullSpan: span,
    pullDiameter,
    stayDiameter,
  } = size;

  const toe: Measure = params.toeDepth ?? times(0.25, width);
  const halfX: Measure = times(0.5, width);
  const halfZ: Measure = times(0.5, length);
  const outerX: Measure = plus(halfX, wall);
  const outerZ: Measure = plus(halfZ, wall);
  const bend: Measure = less(halfZ, toe);
  const rim: Measure = plus(sole, height);
  const upperDepth: Measure = plus(bend, outerZ);
  const beside: Measure = times(0.5, plus(width, wall));
  const stayR: Measure = times(0.5, stayDiameter);
  const pullY: Measure = plus(rim, pullRise);
  const pullZ: Measure = less(times(-1, outerZ), pullBack);
  const heelMidY: Measure = plus(sole, times(0.5, height));
  const heelMidZ: Measure = plus(times(-1, outerZ), times(0.5, wall));
  const innerSeat: Measure = less(seat, halfZ);
  const sideMid: Measure = plus(times(-1, outerZ), times(0.5, upperDepth));
  const grip: IObjectPart.Point = [0, pullY, pullZ];
  const leftGrip: IObjectPart.Point = [beside, rim, innerSeat];
  const rightGrip: IObjectPart.Point = [times(-1, beside), rim, innerSeat];
  const mouth: IObjectPart.Point = [0, rim, halfZ];
  const wear: IObjectPart.Point = [0, sole, innerSeat];
  const upperMount: IObjectPart.Point = [0, times(0.5, height), less(innerSeat, sideMid)];
  const soleMatter = kind === "sock" && params.sheet ? "fabric" : "rubber";
  const halfSpan: Measure = times(0.5, span);
  const matter = kind === "shoe" ? "leather" : "fabric";

  const cloth = (along: "y" | "z"): IObjectPart.IPiece["yields"] =>
    params.sheet && { type: "sheet", along, ...params.sheet };
  const arch = (x: Measure, y: Measure, back: boolean) => ({
    center: { x: 0, y: bend },
    radii: { x, y },
    from: back ? 180 : 0,
    to: back ? 0 : 180,
    segments: 12,
  });

  return declareObjectPart({
    kg,
    pieces: dressPieces(
      {
        sole: {
          shape: {
            type: "extrusion",
            depth: sole,
            outer: [
              { x: times(-1, outerX), y: times(-1, outerZ) },
              { x: outerX, y: times(-1, outerZ) },
              arch(outerX, plus(toe, wall), false),
            ],
          },
          matter: soleMatter,
          color: colors.upper,
          yields: cloth("y"),
          at: wear,
          mount: [0, innerSeat, times(-0.5, sole)],
          turn: tilted("x", 90),
        },
        "left-upper": boxPiece([wall, height, upperDepth], {
          matter,
          color: colors.upper,
          yields: cloth("y"),
          at: leftGrip,
          mount: upperMount,
        }),
        "right-upper": boxPiece([wall, height, upperDepth], {
          matter,
          color: colors.upper,
          yields: cloth("y"),
          at: rightGrip,
          mount: upperMount,
        }),
        toe: {
          shape: {
            type: "extrusion",
            depth: height,
            outer: [arch(outerX, plus(toe, wall), false), arch(halfX, toe, true)],
          },
          matter,
          color: colors.upper,
          yields: cloth("z"),
          at: mouth,
          mount: [0, halfZ, times(-0.5, height)],
          turn: tilted("x", 90),
        },
        heel: boxPiece([width, height, wall], {
          matter,
          color: colors.upper,
          yields: cloth("y"),
          at: grip,
          mount: [0, less(pullY, heelMidY), less(pullZ, heelMidZ)],
        }),
        "left-pull-stay": rodBetween(
          stayR,
          [halfSpan, heelMidY, heelMidZ],
          [halfSpan, pullY, pullZ],
          { matter, color: colors.upper },
        ),
        "right-pull-stay": rodBetween(
          stayR,
          [times(-1, halfSpan), heelMidY, heelMidZ],
          [times(-1, halfSpan), pullY, pullZ],
          { matter, color: colors.upper },
        ),
        pull: rodPiece(times(0.5, pullDiameter), span, {
          matter,
          color: colors.pull,
          at: grip,
          turn: OBJECT_TURNS.Y_TO_POS_X,
        }),
      },
      FITTING_DETAILS.stageFootwear,
    ),
    sites: {
      grip: {
        at: grip,
        turn: OBJECT_TURNS.Y_TO_NEG_Z,
        surface: { type: "span", length: span, radius: times(0.5, pullDiameter) },
        matter,
      },
      leftGrip: {
        at: leftGrip,
        turn: OBJECT_TURNS.Y_TO_POS_X,
        surface: { type: "span", length: wall, radius: times(0.5, wall) },
        matter,
      },
      rightGrip: {
        at: rightGrip,
        turn: OBJECT_TURNS.Y_TO_NEG_X,
        surface: { type: "span", length: wall, radius: times(0.5, wall) },
        matter,
      },
      mouth: {
        at: mouth,
        turn: OBJECT_TURNS.Y_TO_NEG_Z,
        surface: { type: "rectangle", width, depth: length },
        matter,
      },
      wear: {
        at: wear,
        surface: { type: "point" },
        matter: soleMatter,
      },
    },
  });
}
