import type { AutoMovieArchetypeCello } from "../../models/music/AutoMovieArchetypeCello";
import { AutoMovieArchetypeSketch } from "../../models/core/AutoMovieArchetypeSketch";
import { MATERIAL_DENSITIES } from "../authored-measures/MATERIAL_DENSITIES";
import { MEASURE } from "../authored-measures/MEASURE";
import { roundedOutline } from "../device-parts/roundedOutline";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { boxPiece } from "../object-parts/boxPiece";
import { rodBetween } from "../object-parts/rodBetween";
import { rodPiece } from "../object-parts/rodPiece";
import { dressPieces } from "../stage-prop-parts/dressPieces";
import { STRINGED_CELLS } from "../stringed-instruments/STRINGED_CELLS";
import { STRINGED_DRESS } from "../stringed-instruments/STRINGED_DRESS";
import { WOOD_SECTIONS } from "../stringed-instruments/WOOD_SECTIONS";
import { bowedOutline } from "../stringed-instruments/bowedOutline";
import { drawBridge } from "../stringed-instruments/drawBridge";
import { drawPlate } from "../stringed-instruments/drawPlate";
import type { IInstrumentLay } from "./IInstrumentLay";
import { sectionLoft } from "./sectionLoft";
import { stringLeft } from "./stringLeft";
import { stringRun } from "./stringRun";

type Measure = IObjectPart.Measure;

const { plus, less, times, over } = MEASURE;

/** The woods of a bowed instrument, each with its own density. */
const WOODS = {
  maple: { matter: "wood", kgPerM3: MATERIAL_DENSITIES.maple },
  spruce: { matter: "wood", kgPerM3: MATERIAL_DENSITIES.spruce },
  ebony: { matter: "wood", kgPerM3: MATERIAL_DENSITIES.ebony },
} as const;

/** Each string by its place across, in spacings from the middle toward the highest. */
const STRINGS = [
  { id: "string1", across: 1.5, side: 1 },
  { id: "string2", across: 0.5, side: 1 },
  { id: "string3", across: -0.5, side: -1 },
  { id: "string4", across: -1.5, side: -1 },
] as const;

/**
 * The wooden body, neck, bridge, tailpiece, strings and pegs that a violin and a cello share.
 *
 * In the instrument's own axes `+Y` runs from the body's lower end to the scroll, `+Z` out of the
 * belly from the middle of the ribs, and `+X` across. The strings run from the tailpiece over the
 * bridge and the nut to the pegs. The fingerboard and the neck behind it lean back on one
 * straight line, which runs from the nut to the board's projection on the bridge.
 *
 * Each `string<n>Stop<k>` lies where a finger stops the string `k` semitones above the open one,
 * and each `string<n>Bow` midway between the bridge and the board's end.
 */
export function bowedPieces(input: IBowedPieces): IBowedResult {
  const { size, form, plate, soundHole, bridge, tailpiece, lay } = input;
  const { bodyLength, waist, depth, stop, neckLength, neckWidth, neckDepth } = size;
  const { boardThickness, boardLength, bridgeHeight, spacing, nutSpacing, pegboxLength } = size;
  const place = lay.at(0, 0, 0);
  const turn: IObjectPart.Turn = lay.turn;
  const share = (value: Measure): Measure => times(value, bodyLength);
  const alongNeck = (value: Measure): Measure => plus(bodyLength, times(value, neckLength));
  const wide = (value: Measure): Measure => times(value, neckWidth);
  const front: Measure = times(0.5, depth);
  /** A height off the belly, in bridge heights. */
  const off = (value: Measure): Measure => plus(front, times(value, bridgeHeight));
  const plank: Measure = times(plate, depth);
  const bridgeY: Measure = less(bodyLength, stop);
  const stringRadius: Measure = times(times(0.5, size.string), spacing);

  /** The board's face where it meets the nut. */
  const nutFoot: Measure = off(form.boardRise);
  /** How far the board's line rises off the belly for each metre from the nut. */
  const lean: Measure = over(
    less(plus(front, size.projection), nutFoot),
    plus(stop, neckLength),
  );
  /** The board's face this far below the nut. */
  const face = (below: Measure): Measure => plus(nutFoot, times(lean, below));
  const neckHalf: Measure = times(0.5, neckDepth);
  /** Middle of the neck behind the board, this far below the nut. */
  const neckZ = (below: Measure): Measure => less(face(below), plus(boardThickness, neckHalf));
  const nutTop: Measure = off(plus(form.boardRise, form.nutRise));
  const nutEnd: Measure = plus(alongNeck(1), wide(form.nutLength));
  const nutThick: Measure = plus(boardThickness, times(form.nutRise, bridgeHeight));
  /** Middle of the pegbox this far beyond the nut, from which it leans back. */
  const pegboxZ = (beyond: Measure): Measure => less(neckZ(0), times(size.pegboxLean, beyond));
  const pegboxEnd: Measure = plus(alongNeck(1), pegboxLength);
  const scroll: IObjectPart.Point = lay.at(
    0,
    plus(pegboxEnd, wide(form.scrollBeyond)),
    pegboxZ(pegboxLength),
  );

  const outline = (grow: number) => bowedOutline<string>(size, size.outline, grow);
  const level = { at: place, turn, chamfer: form.sectionChamfer };
  const board = (below: Measure): Measure => less(face(below), times(0.5, boardThickness));
  const bridgeTop: Measure = less(off(1), stringRadius);
  const hole: readonly [Measure, Measure, Measure] = [
    times(soundHole.width, waist),
    share(soundHole.length),
    times(times(form.soundHoleCorner, soundHole.width), waist),
  ];
  const opening = (side: 1 | -1) =>
    roundedOutline<string>(...hole, { x: times(times(soundHole.across, side), waist), y: bridgeY });
  const ribs: Measure = times(less(1, times(2, plate)), depth);
  const backShape = { type: "extrusion", outer: outline(1), depth: plank } as const;
  const bellyShape = { ...backShape, holes: [opening(1), opening(-1)] } as const;
  const sheet = (z: Measure) => ({ at: lay.at(0, 0, z), turn });
  const scrolled = [form.scrollSize, form.scrollEyes].map(([radius, width]) =>
    rodPiece(wide(radius!), wide(width!), {
      ...WOODS.maple,
      at: scroll,
      facing: { out: lay.vector(1, 0, 0), along: lay.vector(0, -1, 0) },
    }),
  );
  const gut: Measure = times(form.tailGut, stringRadius);
  const { lower, upper } = tailpiece;
  const bend = lay.at(0, share(times(-1, form.tailGutBend[0])), times(form.tailGutBend[1], front));
  const pieces: Record<string, IObjectPart.IPiece> = {
    body: {
      matter: "wood",
      kgPerM3: input.ribKgPerM3,
      at: place,
      turn,
      shape: {
        type: "extrusion",
        outer: outline(form.ribs[0]),
        holes: [outline(form.ribs[1])],
        depth: ribs,
      },
    },
    back: {
      ...WOODS.maple,
      ...sheet(times(times(0.5, less(plate, 1)), depth)),
      shape: backShape,
      drawing: drawPlate<string>(backShape, false),
    },
    belly: {
      ...WOODS.spruce,
      ...sheet(times(times(0.5, less(1, plate)), depth)),
      shape: bellyShape,
      drawing: drawPlate<string>(bellyShape, true),
    },
    neckHeel: sectionLoft(
      "xz",
      [
        {
          at: share(form.heelFoot[0]),
          half: [wide(0.5), times(form.heelFoot[1], depth)],
          middle: times(form.heelFoot[2], depth),
        },
        {
          at: alongNeck(form.heelMiddle[0]),
          half: [wide(0.5), times(form.heelMiddle[1], depth)],
          middle: times(form.heelMiddle[2], depth),
        },
        {
          at: alongNeck(form.heelTop),
          half: [wide(0.5), neckHalf],
          middle: neckZ(times(less(1, form.heelTop), neckLength)),
        },
      ],
      { ...level, ...WOODS.maple, carving: carved.roundedBack },
    ),
    neck: sectionLoft(
      "xz",
      [
        { at: bodyLength, half: [wide(0.5), neckHalf], middle: neckZ(neckLength) },
        { at: alongNeck(1), half: [wide(times(0.5, form.neckAtNut)), neckHalf], middle: neckZ(0) },
      ],
      { ...level, ...WOODS.maple, carving: carved.roundedBack },
    ),
    fingerboard: sectionLoft(
      "xz",
      [
        {
          at: less(alongNeck(1), boardLength),
          half: [wide(times(0.5, size.flare)), times(0.5, boardThickness)],
          middle: board(boardLength),
        },
        { at: alongNeck(1), half: [wide(0.5), times(0.5, boardThickness)], middle: board(0) },
      ],
      { ...level, ...WOODS.ebony, carving: carved.crownedFace },
    ),
    nut: boxPiece([neckWidth, wide(form.nutLength), nutThick], {
      ...WOODS.ebony,
      at: lay.at(
        0,
        plus(alongNeck(1), wide(times(0.5, form.nutLength))),
        less(nutTop, times(0.5, nutThick)),
      ),
      turn,
    }),
    pegbox: sectionLoft(
      "xz",
      [
        { at: alongNeck(1), half: [wide(times(0.5, form.neckAtNut)), neckHalf], middle: neckZ(0) },
        {
          at: pegboxEnd,
          half: [wide(times(0.5, form.pegboxTip[0])), wide(times(0.5, form.pegboxTip[1]))],
          middle: pegboxZ(pegboxLength),
        },
      ],
      { ...level, ...WOODS.maple, carving: carved.trough },
    ),
    scroll: scrolled[0]!,
    scrollEyes: scrolled[1]!,
    bridge: sectionLoft(
      "xy",
      bridge.map((row, index) => ({
        // The strings lie in its upper edge.
        at: index === bridge.length - 1 ? bridgeTop : off(row.up),
        half: [times(times(0.5, row.wide), spacing), times(times(0.5, row.thick), bridgeHeight)],
        middle: bridgeY,
      })),
      { ...level, ...WOODS.maple, chamfer: times(2, form.bridgeChamfer), carving: drawBridge },
    ),
    tailpiece: sectionLoft(
      "xz",
      [
        { at: share(lower.up), half: [times(times(0.5, lower.wide), spacing), plank], middle: off(lower.off) },
        { at: share(upper.up), half: [times(times(0.5, upper.wide), spacing), plank], middle: off(upper.off) },
      ],
      { ...level, ...WOODS.ebony, carving: carved.crownedFace },
    ),
    tailGut: rodBetween(
      gut,
      bend,
      lay.at(0, share(plus(lower.up, form.tailGutTuck)), off(lower.off)),
      { matter: "plastic" },
    ),
    tailGutEnd: rodBetween(gut, lay.at(0, share(times(-1, form.tailGutEnd)), 0), bend, {
      matter: "plastic",
    }),
  };

  const moves: Record<string, IObjectPart.IMove> = {};
  const sites: Record<string, IObjectPart.ISite> = {};
  const stops: Record<string, IObjectPart.ISite> = {};
  const sounding: Measure = plus(stop, neckLength);
  const stopped: Measure = plus(bridgeY, times(stringLeft({ dimension: "{stop}" }), sounding));
  for (const [index, { id, across, side: own }] of STRINGS.entries()) {
    const side = own === input.high ? 1 : -1;
    const spaces: Measure = times(across, input.high);
    const beyond: Measure = size.pegs[index]!;
    const bridgeAt: IObjectPart.Point = [times(spaces, spacing), bridgeY, off(1)];
    const nutAt: IObjectPart.Point = [times(spaces, nutSpacing), nutEnd, nutTop];
    const pegAt = (x: Measure): IObjectPart.Point =>
      lay.at(x, plus(alongNeck(1), beyond), pegboxZ(beyond));
    const peg = `${id}Peg`;
    Object.assign(pieces, {
      [id]: rodBetween(stringRadius, lay.at(...bridgeAt), lay.at(...nutAt), { matter: "steel" }),
      [`${id}Tail`]: rodBetween(
        stringRadius,
        lay.at(
          times(spaces, spacing),
          share(less(upper.up, form.tailGutTuck)),
          plus(off(upper.off), plank),
        ),
        lay.at(...bridgeAt),
        { matter: "steel" },
      ),
      [`${id}End`]: rodBetween(
        stringRadius,
        lay.at(...nutAt),
        lay.at(
          times(times(0.5, spaces), nutSpacing),
          plus(alongNeck(1), beyond),
          plus(pegboxZ(beyond), wide(form.stringEnd)),
        ),
        { matter: "steel" },
      ),
      [peg]: rodBetween(
        wide(form.pegRadius),
        pegAt(wide(times(times(-1, side), form.pegReach[0]))),
        pegAt(wide(times(side, form.pegReach[1]))),
        { ...WOODS.ebony, on: peg },
      ),
      [`${id}PegHead`]: boxPiece(
        [wide(form.pegHead[0]), wide(form.pegHead[1]), wide(form.pegHead[2])],
        { ...WOODS.ebony, at: pegAt(wide(times(side, form.pegHeadAt))), turn, on: peg },
      ),
    } satisfies Record<string, IObjectPart.IPiece>);
    // A peg turns alone. Its string stays drawn tight.
    moves[peg] = {
      type: "hinge",
      range: "endless",
      at: pegAt(0),
      facing: { out: lay.vector(side, 0, 0), along: lay.vector(0, 0, 1) },
    };
    const run = stringRun(lay, bridgeAt, nutAt, stringRadius);
    sites[id] = run.bar;
    stops[`${id}Stop{stop}`] = run.pointAt(stopped);
    sites[`${id}Bow`] = run.pointAt(plus(bridgeY, times(0.5, less(sounding, boardLength))));
  }
  return {
    panels: ["body", "back", "belly"],
    groups: [{
      index: "stop",
      first: 1,
      count: { name: "stops", value: form.stops, least: 0, reason: "Each stop raises the pitch one semitone." },
      each: { sites: stops },
    }],
    pieces: dressPieces(pieces, [
      ...STRINGED_CELLS,
      [/^string\dPeg$/, STRINGED_DRESS.peg],
      [/^string\dPegHead$/, STRINGED_DRESS.pegHead],
    ]),
    moves,
    sites,
    bridgeY,
    bridgeTop,
    face,
    neckZ,
  };
}

/** What each carved piece shows from the corners of its sections. */
const carved = {
  roundedBack: carve(WOOD_SECTIONS.roundedBack),
  crownedFace: carve(WOOD_SECTIONS.crownedFace),
  trough: carve(WOOD_SECTIONS.trough),
} as const;

type Carving = NonNullable<Parameters<typeof sectionLoft>[2]["carving"]>;

function carve(
  section: (row: Parameters<Carving>[0][number]) => ReturnType<typeof WOOD_SECTIONS.trough<string>>,
): Carving {
  return (rows) => AutoMovieArchetypeSketch.loft<string>(rows.map((row) => section(row)));
}

interface IBowedPieces {
  readonly lay: IInstrumentLay;
  readonly form: AutoMovieArchetypeCello.IBowedForm;

  /** Thickness of back and belly, of the body's depth. */
  readonly plate: number;

  /**
   * Density of the ribs as they are declared, thicker than bent maple and without the blocks and
   * linings behind them, kg/m³.
   */
  readonly ribKgPerM3: number;
  readonly soundHole: AutoMovieArchetypeCello.ISoundHole;
  readonly bridge: readonly AutoMovieArchetypeCello.IBridgeSection[];
  readonly tailpiece: AutoMovieArchetypeCello.ITailpiece;

  /** The side of `+X` the highest string lies on. */
  readonly high: 1 | -1;
  readonly size: {
    readonly outline: AutoMovieArchetypeCello.IOutline;
    readonly bodyLength: Measure;
    readonly lowerBout: Measure;
    readonly waist: Measure;
    readonly upperBout: Measure;

    /** From the back's outside to the belly's. */
    readonly depth: Measure;

    /** From the body's upper end down to the bridge. */
    readonly stop: Measure;

    /** From the body's upper end to the nut. */
    readonly neckLength: Measure;
    readonly neckWidth: Measure;

    /** Of the neck behind the board. */
    readonly neckDepth: Measure;
    readonly boardThickness: Measure;
    readonly boardLength: Measure;

    /** Width of the board's lower end, in neck widths. */
    readonly flare: number;
    readonly bridgeHeight: Measure;

    /** Height over the belly at which the board's line meets the bridge. */
    readonly projection: Measure;

    /** Between neighbouring strings at the bridge and at the nut. */
    readonly spacing: Measure;
    readonly nutSpacing: Measure;

    /** Diameter of a string, in spacings at the bridge. */
    readonly string: number;

    /** From the nut to the scroll, and how far back it leans over each metre. */
    readonly pegboxLength: Measure;
    readonly pegboxLean: number;

    /** Each peg's distance beyond the nut, from the highest string's on. */
    readonly pegs: readonly Measure[];
  };
}

interface IBowedResult {
  readonly panels: readonly string[];
  readonly groups: readonly IObjectPart.IGroup[];
  readonly pieces: Record<string, IObjectPart.IPiece>;
  readonly moves: Record<string, IObjectPart.IMove>;
  readonly sites: Record<string, IObjectPart.ISite>;

  /** Where the bridge stands along the instrument, and its edge under the strings. */
  readonly bridgeY: Measure;
  readonly bridgeTop: Measure;

  /** The board's face this far below the nut. */
  readonly face: (below: Measure) => Measure;

  /** The middle of the neck behind the board, this far below the nut. */
  readonly neckZ: (below: Measure) => Measure;
}
