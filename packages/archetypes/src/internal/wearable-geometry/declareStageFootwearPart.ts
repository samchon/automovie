import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeStageFootwear } from "../../models/props/equipment/AutoMovieArchetypeStageFootwear";
import { MEASURE } from "../authored-measures/MEASURE";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { boxPiece } from "../object-parts/boxPiece";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { ownSizes } from "../object-parts/ownSizes";
import { product } from "../object-parts/product";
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
  params: AutoMovieArchetypeStageFootwear.IPartParams,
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
  const halfSpan: Measure = times(0.5, span);
  const matter = kind === "shoe" ? "leather" : "fabric";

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
          matter: "rubber",
          volume: product<string>(times(2, outerX), times(2, outerZ), sole, 0.85),
          color: colors.upper,
          at: [0, times(0.5, sole), 0],
          turn: tilted("x", 90),
        },
        "left-upper": boxPiece([wall, height, upperDepth], {
          matter,
          color: colors.upper,
          at: [beside, heelMidY, plus(times(-1, outerZ), times(0.5, upperDepth))],
        }),
        "right-upper": boxPiece([wall, height, upperDepth], {
          matter,
          color: colors.upper,
          at: [times(-1, beside), heelMidY, plus(times(-1, outerZ), times(0.5, upperDepth))],
        }),
        toe: {
          shape: {
            type: "extrusion",
            depth: height,
            outer: [arch(outerX, plus(toe, wall), false), arch(halfX, toe, true)],
          },
          matter,
          volume: product<string>(Math.PI, 0.5, plus(halfX, toe), wall, height),
          color: colors.upper,
          at: [0, heelMidY, 0],
          turn: tilted("x", 90),
        },
        heel: boxPiece([width, height, wall], {
          matter,
          color: colors.upper,
          at: [0, heelMidY, heelMidZ],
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
          at: [0, pullY, pullZ],
          turn: OBJECT_TURNS.Y_TO_POS_X,
        }),
      },
      FITTING_DETAILS.stageFootwear,
    ),
    sites: {
      grip: {
        at: [0, pullY, pullZ],
        turn: OBJECT_TURNS.Y_TO_NEG_Z,
        surface: { type: "span", length: span, radius: times(0.5, pullDiameter) },
        matter,
      },
      leftGrip: {
        at: [beside, rim, less(seat, halfZ)],
        turn: OBJECT_TURNS.Y_TO_POS_X,
        surface: { type: "span", length: wall, radius: times(0.5, wall) },
        matter,
      },
      rightGrip: {
        at: [times(-1, beside), rim, less(seat, halfZ)],
        turn: OBJECT_TURNS.Y_TO_NEG_X,
        surface: { type: "span", length: wall, radius: times(0.5, wall) },
        matter,
      },
      mouth: {
        at: [0, rim, halfZ],
        turn: OBJECT_TURNS.Y_TO_NEG_Z,
        surface: { type: "rectangle", width, depth: length },
        matter,
      },
      wear: {
        at: [0, sole, less(seat, halfZ)],
        surface: { type: "point" },
        matter: "rubber",
      },
    },
  });
}
