import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelShapeLoft,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import type { AutoMovieArchetypeHammock } from "../../models/props/household/AutoMovieArchetypeHammock";
import { MEASURE } from "../authored-measures/MEASURE";
import { HAMMOCK_BUILD } from "../hammock/HAMMOCK_BUILD";
import { HAMMOCK_COLORS } from "../hammock/HAMMOCK_COLORS";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { ownSizes } from "../object-parts/ownSizes";
import { product } from "../object-parts/product";
import { rodBetween } from "../object-parts/rodBetween";
import { rodPiece } from "../object-parts/rodPiece";
import { FITTING_DETAILS } from "../prop-detail/FITTING_DETAILS";
import { dressPieces } from "../stage-prop-parts/dressPieces";

type Measure = IObjectPart.Measure;

const { plus, less, times } = MEASURE;

/** Parabolic sections of the cloth along its length and depth below its bars. */
const SECTIONS = [
  [-0.5, 0],
  [-0.25, 0.75],
  [0, 1],
  [0.25, 0.75],
  [0.5, 0],
] as const;

/** The two ends along `X`. */
const ENDS = [
  ["left", 1],
  ["right", -1],
] as const;

/**
 * A quilted cloth between two spreader bars, roped to two posts along `X`, swinging about
 * the line through both anchors on `hanger`.
 */
export function declareHammockPart(
  params: AutoMovieArchetypeHammock.IPartParams,
  reference: typeof AutoMovieArchetypeHammock.REFERENCE,
): IAutoMoviePartAssembly {
  const { size, kg } = ownSizes(reference, params, [params.build]);
  const build = { ...HAMMOCK_BUILD, ...params.build };
  const colors = { ...HAMMOCK_COLORS, ...params.colors };
  const { span, anchorHeight, bedLength, bedWidth, bedThickness, barHeight, sag } = size;
  const post: Measure = times(0.5, size.postDiameter);
  const bar: Measure = times(0.5, size.barDiameter);
  const rope: Measure = times(0.5, size.ropeDiameter);
  const halfWidth: Measure = times(0.5, bedWidth);
  const halfThickness: Measure = times(0.5, bedThickness);
  const swing: Measure = params.swing ?? reference.swing;

  const clothShape = (
    low: Measure,
  ): IAutoMovieModelDeclaration.IBind<IAutoMovieModelShapeLoft, string> => ({
    type: "loft",
    outer: SECTIONS.map(([along, depth]) => {
      const x: Measure = times(along, bedLength);
      const y: Measure = less(barHeight, times(depth, low));
      const under: Measure = less(y, halfThickness);
      const over: Measure = plus(y, halfThickness);
      const right: Measure = times(-1, halfWidth);
      return [
        { x, y: under, z: right },
        { x, y: under, z: halfWidth },
        { x, y: over, z: halfWidth },
        { x, y: over, z: right },
      ];
    }),
  });
  const bedTop = (low: Measure): Measure => plus(less(barHeight, low), halfThickness);

  const pieces: Record<string, IObjectPart.IPiece> = {};
  for (const [side, sign] of ENDS) {
    const postX: Measure = times(0.5 * sign, span);
    const barX: Measure = times(0.5 * sign, bedLength);
    pieces[`${side}Post`] = rodPiece(post, anchorHeight, {
      matter: "wood",
      color: colors.post,
      at: [postX, times(0.5, anchorHeight), 0],
    });
    pieces[`${side}Bar`] = rodPiece(bar, bedWidth, {
      matter: "wood",
      color: colors.bar,
      at: [barX, barHeight, 0],
      turn: OBJECT_TURNS.Y_TO_POS_Z,
      on: "hanger",
    });
    build.ropes.forEach((across, index) => {
      pieces[`${side}Rope${index + 1}`] = rodBetween(
        rope,
        [postX, anchorHeight, 0],
        [barX, barHeight, times(across, halfWidth)],
        { matter: "fabric", color: colors.rope, on: "hanger" },
      );
    });
  }
  pieces["cloth"] = {
    shape: clothShape(sag),
    matter: "fabric",
    volume: product<string>(bedLength, bedWidth, bedThickness),
    color: colors.cloth,
    on: "hanger",
    sites: {
      top: {
        at: [0, bedTop(sag), 0],
        surface: { type: "rectangle", width: times(0.5, bedLength), depth: bedWidth },
        matter: "fabric",
      },
    },
    ...(params.laden !== undefined
      ? {
          form: {
            control: "load",
            rows: [
              { at: 0 },
              {
                at: 1,
                shape: clothShape(params.laden),
                sites: { top: [0, bedTop(params.laden), 0] },
              },
            ],
          },
        }
      : {}),
  };

  return declareObjectPart({
    kg,
    pieces: dressPieces(pieces, FITTING_DETAILS.hammock),
    moves: {
      hanger: {
        type: "hinge",
        at: [0, anchorHeight, 0],
        turn: OBJECT_TURNS.Y_TO_POS_X,
        range: [times(-1, swing), swing],
      },
    },
  });
}
