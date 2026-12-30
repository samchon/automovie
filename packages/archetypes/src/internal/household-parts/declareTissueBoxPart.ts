import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeTissueBox } from "../../models/props/household/AutoMovieArchetypeTissueBox";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { APPARATUS_DRESSES } from "../detail-forms/APPARATUS_DRESSES";
import { JOINERY_DRESSES } from "../detail-forms/JOINERY_DRESSES";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { boxPiece } from "../object-parts/boxPiece";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { openBoxPieces } from "../object-parts/openBoxPieces";
import { ownSizes } from "../object-parts/ownSizes";
import { dressPieces } from "../stage-prop-parts/dressPieces";
import { TISSUE_BOX_COLORS } from "../tissue-box/TISSUE_BOX_COLORS";

type Measure = IObjectPart.Measure;

/** Densities of a folded carton and of loosely stacked tissues, kilograms per cubic metre. Estimated. */
const PACKED = { carton: 215, tissue: 160 } as const;

/** A carton with a stack of tissues and the top one standing in its slot. */
export function declareTissueBoxPart(
  params: AutoMovieArchetypeTissueBox.IPartParams,
  reference: typeof AutoMovieArchetypeTissueBox.REFERENCE,
): IAutoMoviePartAssembly {
  const lesser: readonly unknown[] = [
    params.stackHeight,
    params.stackGap,
    params.gatherWidth,
    params.fanWidth,
    ...(params.sheet === undefined
      ? [params.fanHeight, params.tipWidth, params.fanSway, params.tipSway]
      : []),
  ];
  if (params.kind === "cube") {
    const { size, kg } = ownSizes(reference.cube, params, lesser);
    return carton({ ...size, length: size.side, width: size.side }, kg, params);
  }
  const { size, kg } = ownSizes(reference.rectangular, params, lesser);
  return carton(size, kg, params);
}

function carton(
  size: Readonly<
    Record<Exclude<AutoMovieArchetypeTissueBox.SharedDimension, "mass"> | "length" | "width", Measure>
  >,
  kg: number | undefined,
  params: AutoMovieArchetypeTissueBox.IPartParams,
): IAutoMoviePartAssembly {
  const { length, width, height, wallThickness: wall, slotLength, slotWidth } = size;
  const { tipHeight, tipThickness: thin } = size;
  const colors = { ...TISSUE_BOX_COLORS, ...params.colors };
  const lid: Measure = difference<string>(height, wall);
  const stack: Measure = params.stackHeight ?? scaled<string>(0.7, difference<string>(lid, wall));
  const stackTop: Measure = sum<string>(wall, stack);
  const gap: Measure = scaled<string>(2, sum<string>(wall, params.stackGap ?? wall));
  const heap: IObjectPart.Point = [
    difference<string>(length, gap),
    stack,
    difference<string>(width, gap),
  ];
  const gathered: Measure = params.gatherWidth ?? scaled<string>(0.6, slotLength);
  const fanned: Measure = params.fanWidth ?? scaled<string>(0.76, slotLength);
  const tipWidth: Measure = params.tipWidth ?? scaled<string>(0.4, slotLength);
  const tipSway: Measure = params.tipSway ?? scaled<string>(0.1, slotWidth);
  const tip: Measure = sum<string>(height, tipHeight);
  /** The standing tissue at a height: its width and how far it hangs to the front. */
  const fold = (y: Measure, across: Measure, sway: Measure) => {
    const back: Measure = difference<string>(sway, scaled<string>(0.5, thin));
    const front: Measure = sum<string>(back, thin);
    const [left, right]: readonly [Measure, Measure] = [
      scaled<string>(0.5, across),
      scaled<string>(-0.5, across),
    ];
    return [
      { x: right, y, z: back },
      { x: left, y, z: back },
      { x: left, y, z: front },
      { x: right, y, z: front },
    ];
  };
  const board = { matter: "paper", kgPerM3: PACKED.carton } as const;
  const tissue = { matter: "paper", kgPerM3: PACKED.tissue, color: colors.tissue } as const;
  const [halfLength, halfWidth]: readonly [Measure, Measure] = [
    scaled<string>(0.5, length),
    scaled<string>(0.5, width),
  ];
  const boards = openBoxPieces({ width: length, height: lid, depth: width, wall }, board);
  const end = (side: 1 | -1): IObjectPart.ISite => ({
    at: [scaled<string>(side, halfLength), scaled<string>(0.5, height), 0],
    turn: side === 1 ? OBJECT_TURNS.Y_TO_POS_X : OBJECT_TURNS.Y_TO_NEG_X,
    surface: { type: "rectangle", width, depth: height },
    matter: "paper",
  });
  return declareObjectPart({
    kg,
    pieces: dressPieces(
      {
        ...Object.fromEntries(
          Object.entries(boards).map(([name, piece]) => [name, { ...piece, color: colors.carton }]),
        ),
        top: {
          ...board,
          color: colors.carton,
          at: [0, sum<string>(lid, scaled<string>(0.5, wall)), 0],
          turn: OBJECT_TURNS.Y_TO_POS_Z,
          shape: {
            type: "extrusion",
            outer: [
              { x: scaled<string>(-1, halfLength), y: scaled<string>(-1, halfWidth) },
              { x: halfLength, y: scaled<string>(-1, halfWidth) },
              { x: halfLength, y: halfWidth },
              { x: scaled<string>(-1, halfLength), y: halfWidth },
            ],
            holes: [
              [
                {
                  center: { x: 0, y: 0 },
                  radii: { x: scaled<string>(0.5, slotLength), y: scaled<string>(0.5, slotWidth) },
                  from: 0,
                  to: 360,
                },
              ],
            ],
            depth: wall,
          },
        },
        tissueStack: boxPiece(heap, {
          ...tissue,
          at: [0, sum<string>(wall, scaled<string>(0.5, stack)), 0],
        }),
        // The next one lies on the stack, round the one that stands on it.
        nextTissue: boxPiece([fanned, thin, heap[2]], {
          ...tissue,
          drawn: true,
          at: [0, sum<string>(stackTop, scaled<string>(0.5, thin)), 0],
        }),
        tissueTip: params.sheet === undefined ? {
          ...tissue,
          on: "tissuePull",
          shape: {
            type: "loft",
            outer: [
              fold(stackTop, fanned, 0),
              fold(lid, gathered, 0),
              fold(height, gathered, 0),
              fold(
                sum<string>(height, params.fanHeight ?? scaled<string>(0.5, tipHeight)),
                fanned,
                params.fanSway ?? scaled<string>(0.25, slotWidth),
              ),
              fold(tip, tipWidth, tipSway),
            ],
          },
        } : boxPiece([fanned, tipHeight, thin], {
          ...tissue,
          at: [0, height, 0],
          mount: [0, scaled<string>(-0.5, tipHeight), 0],
          on: "tissuePull",
          yields: { type: "sheet", along: "y", ...params.sheet },
          sites: {
            pullTip: {
              at: [0, scaled<string>(0.5, tipHeight), 0],
              surface: { type: "rectangle", width: fanned, depth: thin },
              matter: "paper",
            },
          },
        }),
        ...(params.sheet === undefined ? {} : {
          tissueStem: {
            ...tissue,
            on: "tissuePull",
            shape: {
              type: "loft" as const,
              outer: [fold(stackTop, fanned, 0), fold(lid, gathered, 0), fold(height, gathered, 0)],
            },
          },
        }),
      },
      [
        [/^(?:floor|front|back|left|right)$/, JOINERY_DRESSES.board],
        [/^tissueStack$/, APPARATUS_DRESSES.sheetY],
      ],
    ),
    moves: {
      // At the end its lower edge leaves the slot.
      tissuePull: {
        type: "slide",
        at: [0, height, 0],
        range: [0, difference<string>(height, stackTop)],
      },
    },
    sites: {
      rest: {
        turn: OBJECT_TURNS.Y_TO_NEG_Y,
        surface: { type: "rectangle", width: length, depth: width },
        matter: "paper",
      },
      leftGrip: end(1),
      rightGrip: end(-1),
      mouth: {
        at: [0, height, 0],
        surface: { type: "rectangle", width: slotLength, depth: slotWidth },
      },
      ...(params.sheet === undefined ? {
        pullTip: {
          on: "tissuePull",
          at: [0, tip, tipSway],
          surface: { type: "rectangle", width: tipWidth, depth: thin },
          matter: "paper",
        },
      } : {
        tissueRoot: {
          on: "tissuePull",
          at: [0, height, 0],
          turn: OBJECT_TURNS.Y_TO_NEG_Y,
          surface: { type: "rectangle", width: fanned, depth: thin },
          matter: "paper",
        },
      }),
    },
  });
}
