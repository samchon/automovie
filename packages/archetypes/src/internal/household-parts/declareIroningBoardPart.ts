import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeIroningSet } from "../../models/props/household/AutoMovieArchetypeIroningSet";
import { difference } from "../authored-measures/difference";
import { quotient } from "../authored-measures/quotient";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { IRONING_SET_COLORS } from "../ironing-set/IRONING_SET_COLORS";
import { APPARATUS_DRESSES } from "../detail-forms/APPARATUS_DRESSES";
import { JOINERY_DRESSES } from "../detail-forms/JOINERY_DRESSES";
import { ROUND_DRESSES } from "../detail-forms/ROUND_DRESSES";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { boxPiece } from "../object-parts/boxPiece";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { ownSizes } from "../object-parts/ownSizes";
import { product } from "../object-parts/product";
import { rodBetween } from "../object-parts/rodBetween";
import { rodPiece } from "../object-parts/rodPiece";
import { dressPieces } from "../stage-prop-parts/dressPieces";

type Measure = IObjectPart.Measure;

/** A steel mesh under its padding as a whole, kilograms per cubic metre, and the bore of a leg by its radius. Estimates. */
const MAKE = { top: 250, bore: 0.9 } as const;

/**
 * An ironing board on two frames crossed at a pin, its narrow nose toward `+Z`.
 *
 * Lowering the board leads both frames: the outer one turns about its rear foot and bears the
 * board at its top bar, and the inner one turns back twice as far about the pin.
 */
export function declareIroningBoardPart(
  params: AutoMovieArchetypeIroningSet.IBoardPartParams,
  reference: (typeof AutoMovieArchetypeIroningSet.REFERENCE)["ironingBoard"],
  stock: typeof AutoMovieArchetypeIroningSet.BOARD_BUILD,
): IAutoMoviePartAssembly {
  const form = { ...stock, ...params.build };
  const colors = { ...IRONING_SET_COLORS.ironingBoard, ...params.colors };
  const { size, kg } = ownSizes(reference, params, [
    params.build,
    params.noseWidth,
    params.restWidth,
    params.rearFoot,
    params.frontFoot,
    params.outerFrameWidth,
    params.innerFrameWidth,
  ]);
  const { height, boardLength: length, boardWidth: width, boardThickness: thickness } = size;
  const { noseLength: nose, legDiameter: thick, restLength: rest } = size;
  const noseWidth: Measure = params.noseWidth ?? scaled<string>(0.4, width);
  const restWidth: Measure = params.restWidth ?? scaled<string>(0.6, width);
  const rear: Measure = scaled<string>(-1, params.rearFoot ?? scaled<string>(0.44, length));
  const front: Measure = params.frontFoot ?? scaled<string>(0.16, length);
  const outer: Measure = params.outerFrameWidth ?? scaled<string>(0.68, width);
  const inner: Measure = params.innerFrameWidth ?? scaled<string>(0.48, width);
  const radius: Measure = scaled<string>(0.5, thick);
  const half: Measure = scaled<string>(0.5, length);
  const side: Measure = scaled<string>(0.5, width);
  const tip: Measure = scaled<string>(0.5, noseWidth);
  const under: Measure = difference<string>(height, thickness);
  const bearing: Measure = difference<string>(under, radius);
  const shoulder: Measure = difference<string>(nose, half);
  const middle: Measure = scaled<string>(0.5, sum<string>(front, rear));
  const pin: Measure = scaled<string>(0.5, under);
  const restHeight: Measure = scaled<string>(form.rest, thickness);
  const folded: Measure = scaled<string>(form.folded, thick);
  // The outer leg from its foot: how high and how far ahead its top stands, and its length.
  const up: Measure = difference<string>(bearing, radius);
  const ahead: Measure = difference<string>(front, rear);
  const leg: Measure = {
    function: "sqrt",
    of: sum<string>(product<string>(up, up), product<string>(ahead, ahead)),
  };
  const lean = (rise: Measure): Measure => ({ function: "asin", of: quotient<string>(rise, leg) });
  const fold: Measure = difference<string>(lean(up), lean(difference<string>(folded, radius)));

  const steel = { matter: "steel", color: colors.frame } as const;
  const tube = { ...steel, bore: scaled<string>(MAKE.bore, radius) } as const;
  const bar = (
    long: Measure,
    y: Measure,
    z: Measure,
    more: Pick<Parameters<typeof rodPiece>[2], "matter" | "color" | "bore" | "on">,
  ): IObjectPart.IPiece =>
    rodPiece(radius, long, { ...more, at: [0, y, z], turn: OBJECT_TURNS.Y_TO_POS_X_ROLL });
  const legs = (name: string, apart: Measure, low: Measure, high: Measure, on: string) =>
    Object.fromEntries(
      ([["Left", 0.5], ["Right", -0.5]] as const).map(([hand, share]) => {
        const x: Measure = scaled<string>(share, apart);
        return [`${name}${hand}`, rodBetween(radius, [x, radius, low], [x, bearing, high], { ...tube, on })];
      }),
    );
  const rubber = { matter: "rubber", color: colors.foot } as const;

  return declareObjectPart({
    kg,
    pieces: dressPieces(
      {
        top: {
          matter: "fabric",
          color: colors.cloth,
          kgPerM3: MAKE.top,
          on: "boardHeight",
          at: [0, difference<string>(height, scaled<string>(0.5, thickness)), 0],
          // It lies on its back, so the nose is at the lower end of its own plane.
          turn: OBJECT_TURNS.Y_TO_NEG_Z,
          shape: {
            type: "extrusion",
            outer: [
              { x: scaled<string>(-1, side), y: half },
              { x: side, y: half },
              { x: side, y: shoulder },
              { x: tip, y: scaled<string>(-1, half) },
              { x: scaled<string>(-1, tip), y: scaled<string>(-1, half) },
              { x: scaled<string>(-1, side), y: shoulder },
            ],
            depth: thickness,
          },
          volume: product<string>(
            thickness,
            sum<string>(
              product<string>(width, difference<string>(length, nose)),
              product<string>(scaled<string>(0.5, sum<string>(width, noseWidth)), nose),
            ),
          ),
        },
        restPlate: boxPiece([restWidth, restHeight, rest], {
          ...steel,
          on: "boardHeight",
          at: [
            0,
            sum<string>(under, scaled<string>(0.5, restHeight)),
            scaled<string>(-1, sum<string>(half, scaled<string>(0.5, rest))),
          ],
        }),
        ...legs("outerLeg", outer, rear, front, "outerFrame"),
        outerTop: bar(outer, bearing, front, { ...tube, on: "outerFrame" }),
        outerFoot: bar(width, radius, rear, { ...rubber, on: "outerFrame" }),
        crossPin: bar(outer, pin, middle, { ...steel, on: "outerFrame" }),
        ...legs("innerLeg", inner, front, rear, "innerFrame"),
        innerTop: bar(inner, bearing, rear, { ...tube, on: "innerFrame" }),
        innerFoot: bar(width, radius, front, { ...rubber, on: "innerFrame" }),
      },
      [
        [/^restPlate$/, JOINERY_DRESSES.board],
        [/Foot$/, APPARATUS_DRESSES.grip],
        [/^(?:outer|inner)(?:Leg|Top)|^crossPin$/, ROUND_DRESSES.bar],
      ],
    ),
    moves: {
      boardHeight: {
        type: "slide",
        range: [0, difference<string>(bearing, folded)],
        at: [0, height, 0],
        turn: OBJECT_TURNS.Y_TO_NEG_Y,
      },
      outerFrame: {
        type: "hinge",
        range: [0, fold],
        drive: "follower",
        at: [0, radius, rear],
        turn: OBJECT_TURNS.Y_TO_POS_X_ROLL,
      },
      innerFrame: {
        type: "hinge",
        range: [0, scaled<string>(2, fold)],
        drive: "follower",
        on: "outerFrame",
        at: [0, pin, middle],
        turn: OBJECT_TURNS.Y_TO_NEG_X_ROLL,
      },
    },
    sites: {
      boardTop: {
        at: [0, height, scaled<string>(-0.5, nose)],
        surface: { type: "rectangle", width, depth: difference<string>(length, nose) },
        matter: "fabric",
        on: "boardHeight",
      },
      taperedNose: {
        at: [0, height, difference<string>(half, scaled<string>(0.5, nose))],
        surface: { type: "rectangle", width: noseWidth, depth: nose },
        matter: "fabric",
        on: "boardHeight",
      },
      ironRest: {
        at: [
          0,
          sum<string>(under, restHeight),
          scaled<string>(-1, sum<string>(half, scaled<string>(0.5, rest))),
        ],
        surface: { type: "rectangle", width: restWidth, depth: rest },
        matter: "steel",
        on: "boardHeight",
      },
    },
    rig: {
      couplings: [
        {
          // The board slides over the top bar, which sinks as far as the board does.
          type: "formula",
          id: "outerRest",
          leader: { of: "boardHeight" },
          follower: { of: "outerFrame" },
          value: {
            type: "-",
            left: lean(up),
            right: {
              type: "asin",
              of: { type: "/", left: { type: "-", left: up, right: "leader" }, right: leg },
            },
          },
        },
        {
          type: "sum",
          id: "innerRest",
          terms: [
            { coordinate: { of: "innerFrame" }, factor: 1 },
            { coordinate: { of: "outerFrame" }, factor: -2 },
          ],
          range: { least: 0, most: 0 },
        },
      ],
    },
  });
}
