import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeGuitar } from "../../models/music/AutoMovieArchetypeGuitar";
import { AutoMovieArchetypeSketch as Sketch } from "../../models/core/AutoMovieArchetypeSketch";
import { MATERIAL_DENSITIES } from "../authored-measures/MATERIAL_DENSITIES";
import { MEASURE } from "../authored-measures/MEASURE";
import { circleOutline } from "../device-parts/circleOutline";
import { BAR_LAYS } from "../object-parts/BAR_LAYS";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { boxPiece } from "../object-parts/boxPiece";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { ownSizes } from "../object-parts/ownSizes";
import { rodBetween } from "../object-parts/rodBetween";
import { rodPiece } from "../object-parts/rodPiece";
import { dressPieces } from "../stage-prop-parts/dressPieces";
import { GUITAR_BUILD } from "../stringed-instruments/GUITAR_BUILD";
import { STRINGED_CELLS } from "../stringed-instruments/STRINGED_CELLS";
import { STRINGED_DRESS } from "../stringed-instruments/STRINGED_DRESS";
import { WOOD_SECTIONS } from "../stringed-instruments/WOOD_SECTIONS";
import { bowedOutline } from "../stringed-instruments/bowedOutline";
import { drawPinnedBridge } from "../stringed-instruments/drawPinnedBridge";
import { drawPlate } from "../stringed-instruments/drawPlate";
import { bowedArea } from "./bowedArea";
import { layInstrument } from "./layInstrument";
import { sectionLoft } from "./sectionLoft";
import { stringLeft } from "./stringLeft";
import { stringRun } from "./stringRun";

type Measure = IObjectPart.Measure;

const { plus, less, times, over } = MEASURE;

const WOODS = {
  /** The bent sides are declared about three times as thick as they are, an estimate. */
  side: { matter: "wood", kgPerM3: 383 },
  back: { matter: "wood", kgPerM3: MATERIAL_DENSITIES.rosewood },
  top: { matter: "wood", kgPerM3: MATERIAL_DENSITIES.spruce },
  neck: { matter: "wood", kgPerM3: MATERIAL_DENSITIES.mahogany },
  board: { matter: "wood", kgPerM3: MATERIAL_DENSITIES.ebony },
  bone: { matter: "ceramic", kgPerM3: MATERIAL_DENSITIES.bone },
} as const;
const METAL = { matter: "steel" } as const;

/**
 * Each string's place across, in shares of the outer strings' span from the middle toward the
 * highest, and its post among the three on its side.
 */
const STRINGS = [
  { id: "string1", across: 0.5, side: 1, post: 0 },
  { id: "string2", across: 0.3, side: 1, post: 1 },
  { id: "string3", across: 0.1, side: 1, post: 2 },
  { id: "string4", across: -0.1, side: -1, post: 2 },
  { id: "string5", across: -0.3, side: -1, post: 1 },
  { id: "string6", across: -0.5, side: -1, post: 0 },
] as const;

/**
 * A steel-string guitar lying on its back: the hollow body from its tail at `-X` to the neck joint
 * at the origin, the neck from there to the nut and the headstock beyond, leaning back.
 *
 * The strings run over the frets from the nut to the saddle, higher at the saddle. The frets are
 * the equal-tempered stops of the scale length from the nut, and a fingertip stops the strings
 * midway between a fret and the one before it.
 */
export function declareGuitarPart(
  params: AutoMovieArchetypeGuitar.IPartParams,
  reference: typeof AutoMovieArchetypeGuitar.REFERENCE & Record<"scale" | "nut" | "saddle", number>,
): IAutoMoviePartAssembly {
  const { size, kg } = ownSizes(reference, params, [params.build]);
  const build: AutoMovieArchetypeGuitar.IBuild = { ...GUITAR_BUILD, ...params.build };
  const { bodyLength, bodyWidth, bodyDepth, neckThickness, head, scale, nut, saddle } = size;
  const high = params.handed === "left" ? -1 : 1;
  const nuts = (value: number): Measure => times(value, nut);
  const long = (value: number): Measure => times(value, bodyLength);

  const reach: Measure = times(scale, less(1, stringLeft(build.joint)));
  const boardLength: Measure = times(scale, less(1, stringLeft(build.frets + 1)));
  const board: Measure = times(build.board, neckThickness);
  const neckHalf: Measure = times(0.5, less(neckThickness, board));
  /** Height of the board's face; the soundboard's is the body's depth. */
  const face: Measure = plus(bodyDepth, board);
  const fret: Measure = nuts(build.fret);
  const span: Measure = nuts(build.strings.span);
  /** Heights of the strings' undersides over the board's face. */
  const low: Measure = nuts(build.strings.nut);
  const tall: Measure = nuts(build.strings.saddle);
  const bridgeX: Measure = less(reach, scale);
  const plank: Measure = times(build.plate, bodyDepth);
  const bridgeHigh: Measure = times(build.bridge.high, bodyDepth);
  const broad = (value: number): Measure => long(value * build.bridge.broad);
  const headWidth: Measure = times(size.headWidthRatio, nut);
  const thick: Measure = times(build.headstock.thick, neckThickness);

  const lay = layInstrument("onBack", [0, 0, 0]);
  const widths = {
    bodyLength,
    lowerBout: bodyWidth,
    waist: times(build.waist, bodyWidth),
    upperBout: times(build.upperBout, bodyWidth),
  };
  const outline = (grow: number) => bowedOutline<string>(widths, build.outline, grow);
  const area = (grow: number): Measure => bowedArea(widths, build.outline, grow);
  const flat = (z: Measure) => ({ at: lay.at(0, long(-1), z), turn: lay.turn() });
  const hole: Measure = times(build.soundHole.wide / 2, bodyWidth);
  const ribs: Measure = times(1 - 2 * build.plate, bodyDepth);
  const inside: number = 1 - 2 * build.side;
  const backShape = { type: "extrusion", outer: outline(1), depth: plank } as const;
  const bellyShape = {
    ...backShape,
    holes: [circleOutline<string>(hole, { x: 0, y: long(build.soundHole.up) })],
  } as const;

  /** Half the board's width this far below the nut, its edges an even way from the outer strings. */
  const halfAt = (below: Measure): Measure =>
    plus(nuts(0.5), times(over(less(saddle, span), times(2, scale)), below));
  const carved = { at: lay.at(0, 0, 0), turn: lay.turn(), chamfer: build.sectionChamfer };
  const neckZ: Measure = less(bodyDepth, neckHalf);
  const heelHalf: Measure = times(build.heel / 2, bodyDepth);
  const middling: Measure = times(build.heelMiddle[1], heelHalf);
  const boardZ: Measure = plus(bodyDepth, times(0.5, board));
  const rounded: Parameters<typeof sectionLoft>[2]["carving"] = (rows) =>
    Sketch.loft<string>(rows.map((row) => WOOD_SECTIONS.roundedBack(row)));
  /** Height of the headstock's face this far beyond the nut. */
  const headFace = (beyond: Measure): Measure =>
    less(bodyDepth, times(build.headstock.lean, beyond));
  const headSection = (share: number, halfWidth: Measure) => {
    const beyond: Measure = times(share, head);
    return {
      at: plus(reach, beyond),
      half: [halfWidth, times(0.5, thick)] as const,
      middle: less(headFace(beyond), times(0.5, thick)),
    };
  };
  const nutThick: Measure = plus(board, low);
  const saddleHigh: Measure = plus(board, tall);
  const button = { ...WOODS.bone, length: nuts(build.strapButton[1]) };
  const heelAt: IObjectPart.Point = [
    plus(long(-build.heelFoot), times(build.heelButtonUp, reach)),
    less(bodyDepth, heelHalf),
    times(-high, halfAt(reach)),
  ];
  const tailAt: IObjectPart.Point = [long(-1), times(0.5, bodyDepth), 0];

  const pieces: Record<string, IObjectPart.IPiece> = {
    body: {
      ...WOODS.side,
      ...flat(times(0.5, bodyDepth)),
      shape: { type: "extrusion", outer: outline(1), holes: [outline(inside)], depth: ribs },
      volume: times(ribs, less(area(1), area(inside))),
    },
    back: {
      ...WOODS.back,
      ...flat(times(0.5, plank)),
      shape: backShape,
      volume: times(plank, area(1)),
      drawing: drawPlate<string>(backShape, false),
    },
    belly: {
      ...WOODS.top,
      ...flat(less(bodyDepth, times(0.5, plank))),
      shape: bellyShape,
      volume: times(plank, less(area(1), times(Math.PI, times(hole, hole)))),
      drawing: drawPlate<string>(bellyShape, false),
    },
    neckHeel: sectionLoft(
      "xz",
      [
        {
          at: long(-build.heelFoot),
          half: [halfAt(reach), heelHalf],
          middle: less(bodyDepth, heelHalf),
        },
        {
          at: times(build.heelMiddle[0], reach),
          half: [halfAt(reach), middling],
          middle: less(bodyDepth, middling),
        },
        {
          at: times(build.heelTop, reach),
          half: [halfAt(times(1 - build.heelTop, reach)), neckHalf],
          middle: neckZ,
        },
      ],
      { ...carved, ...WOODS.neck, carving: rounded },
    ),
    neck: sectionLoft(
      "xz",
      [
        { at: 0, half: [halfAt(reach), neckHalf], middle: neckZ },
        { at: reach, half: [halfAt(0), neckHalf], middle: neckZ },
      ],
      { ...carved, ...WOODS.neck, carving: rounded },
    ),
    // Frets lie straight across it, so its face stays flat.
    fingerboard: sectionLoft(
      "xz",
      [
        {
          at: less(reach, boardLength),
          half: [halfAt(boardLength), times(0.5, board)],
          middle: boardZ,
        },
        { at: reach, half: [halfAt(0), times(0.5, board)], middle: boardZ },
      ],
      { ...carved, ...WOODS.board },
    ),
    nut: boxPiece([nuts(build.nutLength), nutThick, nut], {
      ...WOODS.bone,
      at: [plus(reach, nuts(build.nutLength / 2)), plus(bodyDepth, times(0.5, nutThick)), 0],
    }),
    headstock: sectionLoft(
      "xz",
      [
        headSection(0, nuts(0.5)),
        headSection(build.headTaper, times(0.5, headWidth)),
        headSection(1, times(0.5, headWidth)),
      ],
      { ...carved, ...WOODS.neck },
    ),
    bridge: {
      ...boxPiece([broad(1), bridgeHigh, times(build.bridge.long, bodyWidth)], {
        ...WOODS.board,
        at: [
          less(bridgeX, broad(build.bridgeAhead)),
          plus(bodyDepth, times(0.5, bridgeHigh)),
          0,
        ],
      }),
      drawing: drawPinnedBridge<string>(
        STRINGS.map(({ across }) => times(across * high, saddle)),
      ),
    },
    saddle: boxPiece([broad(build.saddleSize[0]), saddleHigh, times(build.saddleSize[1], saddle)], {
      ...WOODS.bone,
      at: [bridgeX, plus(bodyDepth, times(0.5, saddleHigh)), 0],
    }),
    tailButton: strapButton(
      [less(tailAt[0], times(0.5, button.length)), tailAt[1], 0],
      OBJECT_TURNS.Y_TO_NEG_X,
    ),
    heelButton: strapButton(
      [heelAt[0], heelAt[1], less(heelAt[2], times(0.5 * high, button.length))],
      high === 1 ? OBJECT_TURNS.Y_TO_NEG_Z : OBJECT_TURNS.Y_TO_POS_Z,
    ),
  };
  const sites: Record<string, IObjectPart.ISite> = {
    lap: {
      at: [
        long(build.outline.waist[Math.floor(build.outline.waist.length / 2)]!.up - 1),
        times(0.5, bodyDepth),
        times((high * build.waist) / 2, bodyWidth),
      ],
      turn: BAR_LAYS[high === 1 ? "x+z" : "x-z"].site,
      surface: { type: "rectangle", width: long(build.lapContact), depth: bodyDepth },
      matter: "wood",
    },
    strapTail: {
      at: tailAt,
      turn: OBJECT_TURNS.Y_TO_NEG_X,
      surface: { type: "point" },
      matter: "ceramic",
    },
    strapHeel: {
      at: heelAt,
      turn: BAR_LAYS[high === 1 ? "x-z" : "x+z"].site,
      surface: { type: "point" },
      matter: "ceramic",
    },
    neck: {
      at: [times(0.5, reach), face, 0],
      surface: { type: "span", length: reach },
      matter: "wood",
    },
    body: {
      // The strings between the neck's joint and the saddle, at their height in the middle.
      at: [times(0.5, bridgeX), underside(less(reach, times(0.5, bridgeX))), 0],
      surface: { type: "rectangle", width: times(-1, bridgeX), depth: saddle },
      matter: "steel",
    },
  };
  for (let n = 1; n <= build.frets; ++n) {
    pieces[`fretWire${n}`] = rodPiece(fret, nut, {
      ...METAL,
      at: [plus(bridgeX, times(stringLeft(n), scale)), face, 0],
      turn: OBJECT_TURNS.Y_TO_POS_Z,
    });
    const x: Measure = plus(
      bridgeX,
      times(times(0.5, plus(stringLeft(n - 1), stringLeft(n))), scale),
    );
    const below: Measure = less(reach, x);
    const across: Measure = plus(span, times(over(less(saddle, span), scale), below));
    sites[`fret${n}`] = {
      at: [x, plus(face, fret), 0],
      turn: BAR_LAYS["z+y"].site,
      surface: { type: "span", length: across },
      matter: "steel",
    };
    for (const { id, across: share } of STRINGS)
      sites[`${id}Fret${n}`] = {
        at: [x, underside(below), times(share * high, across)],
        turn: BAR_LAYS["z+y"].site,
        surface: { type: "point" },
        matter: "steel",
      };
  }
  const moves: Record<string, IObjectPart.IMove> = {};
  for (const [index, { id, across: share, side: own, post: place }] of STRINGS.entries()) {
    const radius: Measure = nuts(build.strings.gauges[index]! / 2);
    const side: number = own * high;
    const beyond: Measure = times(build.pegs.along[place]!, head);
    const x: Measure = plus(reach, beyond);
    const post: Measure = times(side * build.pegs.across, headWidth);
    /** Height of the tuner's gear under the headstock. */
    const y: Measure = less(headFace(beyond), plus(thick, nuts(build.postRadius)));
    const atNut: IObjectPart.Point = [
      reach,
      plus(face, low, radius),
      times(share * high, span),
    ];
    const atSaddle: IObjectPart.Point = [
      bridgeX,
      plus(face, tall, radius),
      times(share * high, saddle),
    ];
    const peg = `${id}Peg`;
    const edge: Measure = times(side / 2, headWidth);
    Object.assign(pieces, {
      [id]: rodBetween(radius, atSaddle, atNut, METAL),
      [`${id}Tail`]: rodBetween(
        radius,
        [
          less(bridgeX, broad(build.stringTail[0])),
          plus(bodyDepth, times(build.stringTail[1], bridgeHigh)),
          atSaddle[2],
        ],
        atSaddle,
        METAL,
      ),
      [`${id}End`]: rodBetween(
        radius,
        atNut,
        [
          x,
          plus(headFace(beyond), nuts(build.postRise[0])),
          less(post, nuts(build.postRadius * side)),
        ],
        METAL,
      ),
      [`${id}Post`]: rodBetween(
        nuts(build.postRadius),
        [x, y, post],
        [x, plus(headFace(beyond), nuts(build.postRise[1])), post],
        METAL,
      ),
      [`${id}Gear`]: boxPiece([nuts(build.gear[0]), nuts(build.gear[1]), nuts(build.gear[2])], {
        ...METAL,
        at: [x, y, post],
      }),
      [peg]: rodBetween(
        nuts(build.pegRadius),
        [x, y, post],
        [x, y, plus(edge, nuts(build.pegReach[0] * side))],
        { ...METAL, on: peg },
      ),
      [`${id}PegHead`]: boxPiece(
        [nuts(build.pegHead[0]), nuts(build.pegHead[1]), nuts(build.pegHead[2])],
        { ...METAL, at: [x, y, plus(edge, nuts(build.pegReach[1] * side))], on: peg },
      ),
    } satisfies Record<string, IObjectPart.IPiece>);
    // A peg turns alone. Its post stands still and its string stays drawn tight.
    moves[peg] = {
      type: "hinge",
      range: "endless",
      at: [x, y, post],
      turn: side === 1 ? OBJECT_TURNS.Y_TO_POS_Z : OBJECT_TURNS.Y_TO_NEG_Z,
    };
    sites[id] = stringRun(
      lay,
      [atSaddle[2], atSaddle[0], atSaddle[1]],
      [atNut[2], atNut[0], atNut[1]],
      radius,
    ).bar;
  }
  return declareObjectPart({
    kg,
    pieces: dressPieces(pieces, [
      ...STRINGED_CELLS,
      [/^string\dPegHead$/, STRINGED_DRESS.tunerButton],
    ]),
    moves,
    sites,
  });

  /** Height of the strings' undersides this far below the nut. */
  function underside(below: Measure): Measure {
    return plus(face, low, times(over(less(tall, low), scale), below));
  }

  function strapButton(at: IObjectPart.Point, turn: IObjectPart.Turn): IObjectPart.IPiece {
    return rodPiece(nuts(build.strapButton[0]), button.length, { ...WOODS.bone, at, turn });
  }
}
