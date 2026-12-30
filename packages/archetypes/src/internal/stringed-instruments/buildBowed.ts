import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelFit,
  IAutoMovieModelJoint,
  IAutoMovieModelRelation,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieArchetypeCello } from "../../models/music/AutoMovieArchetypeCello";
import { chamferedSection } from "../authored-measures/chamferedSection";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { smaller } from "../authored-measures/smaller";
import { sum } from "../authored-measures/sum";
import { bevelledBlock } from "../device-parts/bevelledBlock";
import { boxPart } from "../device-parts/boxPart";
import { extrudedPart } from "../device-parts/extrudedPart";
import { rodPart } from "../device-parts/rodPart";
import { roundPart } from "../device-parts/roundPart";
import { roundedOutline } from "../device-parts/roundedOutline";
import { bowedOutline } from "./bowedOutline";

type Bind<D extends string> = IAutoMovieModelDeclaration.IBind<number, D>;
type Node<T, D extends string> = IAutoMovieModelDeclaration.INode<T, D>;

/** Each string by its place across, in spacings from the middle toward the highest. */
const STRINGS = [
  { id: "string1", across: 1.5, side: 1 },
  { id: "string2", across: 0.5, side: 1 },
  { id: "string3", across: -0.5, side: -1 },
  { id: "string4", across: -1.5, side: -1 },
] as const;

/**
 * The wooden body, neck, bridge, tailpiece, strings and pegs that a violin and
 * a cello share, in the instrument's own axes: `+Y` from the body's lower end
 * to the scroll, `+Z` out of the belly from the middle of the ribs, and `+X`
 * across.
 *
 * The strings run from the tailpiece over the bridge and the nut to the pegs.
 * The fingerboard and the neck behind it lean back on one straight line, which
 * runs from the nut to the fingerboard's projection on the bridge.
 *
 * @param input The sizes, the build, the colors and how the instrument's axes lie in the
 *   model.
 * @returns The parts, what places them, the pegs' joints, the places along each
 *   string, and the heights the caller's contacts need.
 */
export function buildBowed<D extends string>(input: IBowed<D>): IBowedBody<D> {
  const {
    bodyLength, waist, depth, stop, neckLength, neckWidth, neckDepth,
    boardThickness, boardLength, bridgeHeight, projection, spacing, nutSpacing,
    pegboxLength, soundHole, bridge, tailpiece, stops, lay, out, facing,
  } = input;
  const share = (value: Bind<D>): Bind<D> => scaled(value, bodyLength);
  const alongNeck = (value: Bind<D>): Bind<D> =>
    sum(bodyLength, scaled(value, neckLength));
  const front: Bind<D> = scaled(0.5, depth);
  /** A height off the belly, in bridge heights. */
  const off = (value: Bind<D>): Bind<D> => sum(
    front,
    scaled(value, bridgeHeight),
  );
  const plate: Bind<D> = scaled(input.plate, depth);
  const bridgeY: Bind<D> = difference(bodyLength, stop);
  const stringRadius: Bind<D> = scaled(scaled<D>(0.5, input.string), spacing);
  /** The board's face where it meets the nut. */
  const nutFoot = off(input.boardRise);
  /** How far the board's line rises off the belly for each metre from the nut. */
  const lean: Bind<D> = {
    operator: "/",
    left: difference(sum(front, projection), nutFoot),
    right: sum(stop, neckLength),
  };
  /** The board's face this far below the nut. */
  const face = (below: Bind<D>): Bind<D> =>
    sum(nutFoot, { operator: "*", left: lean, right: below });
  const onNeck = (value: Bind<D>): Bind<D> => scaled(value, neckLength);
  const neckHalf: Bind<D> = scaled(0.5, neckDepth);
  /** Middle of the neck behind the board, this far below the nut. */
  const neckZ = (below: Bind<D>): Bind<D> =>
    difference(face(below), sum(boardThickness, neckHalf));
  const nutTop = off(sum<D>(input.boardRise, input.nutRise));
  const nutEnd: Bind<D> = sum(alongNeck(1), scaled(input.nutLength, neckWidth));
  /** Middle of the pegbox this far beyond the nut, from which it leans back. */
  const pegboxZ = (beyond: Bind<D>): Bind<D> =>
    difference(neckZ(onNeck(0)), scaled(input.pegboxLean, beyond));
  const pegboxEnd: Bind<D> = sum(alongNeck(1), pegboxLength);
  const scroll = {
    y: sum(pegboxEnd, scaled(input.scrollBeyond, neckWidth)),
    z: pegboxZ(pegboxLength),
  };
  const level = (
    y: Bind<D>,
    halfWidth: Bind<D>,
    halfDepth: Bind<D>,
    z: Bind<D>,
  ) =>
    chamferedSection<D>(
      "xz",
      y,
      halfWidth,
      halfDepth,
      scaled(input.sectionChamfer, {
        operator: "min",
        left: halfWidth,
        right: halfDepth,
      }),
      {
        x: 0,
        other: z,
      },
    );
  const boardZ = (below: Bind<D>): Bind<D> =>
    difference(face(below), scaled(0.5, boardThickness));
  const upright = (z: Bind<D>, wide: number, thick: number) =>
    chamferedSection<D>(
      "xy",
      z,
      scaled(scaled<D>(0.5, wide), spacing),
      scaled(scaled<D>(0.5, thick), bridgeHeight),
      scaled(scaled<D>(input.bridgeChamfer, thick), bridgeHeight),
      { x: 0, other: bridgeY },
    );
  // The strings lie in the bridge's upper edge.
  const saddle = bridge[bridge.length - 1]!;
  const bridgeTop: Bind<D> = difference(off(1), stringRadius);
  const { lower, upper } = tailpiece;
  const opening = (side: 1 | -1) =>
    roundedOutline<D>(
      scaled(soundHole.width, waist),
      share(soundHole.length),
      scaled(scaled<D>(input.soundHoleCorner, soundHole.width), waist),
      { x: scaled(scaled<D>(side, soundHole.across), waist), y: bridgeY },
    );
  const strings = STRINGS.map((string, index) => ({
    id: string.id,
    across: scaled<D>(input.high, string.across),
    side: scaled<D>(input.high, string.side),
    beyond: input.pegs[index]!,
  }));
  /** Where a string crosses the bridge and where it ends on the nut. */
  const endsOf = (across: Bind<D>) => ({
    bridgeAt: lay(scaled(across, spacing), bridgeY, off(1)),
    nutAt: lay(scaled(across, nutSpacing), nutEnd, nutTop),
  });
  const pegAt = (beyond: Bind<D>, x: Bind<D>) =>
    lay(x, sum(alongNeck(1), beyond), pegboxZ(beyond));
  const put = (
    part: string,
    at: { x?: Bind<D>; y?: Bind<D>; z?: Bind<D> },
    child: Omit<IAutoMovieModelAnchor, "part"> = {},
  ): Node<IAutoMovieModelConnection, D> => ({
    parent: { part: null, offset: lay(at.x ?? 0, at.y ?? 0, at.z ?? 0), facing },
    child: { ...child, part },
  });
  /** Turns a round part's own `+Y` across the instrument. */
  const across = { align: { y: "center" }, turn: { z: -90 } } as const;
  const loft = (
    id: string,
    outer: readonly (readonly IAutoMovieModelDeclaration.IBind<IAutoMovieVector3, D>[])[],
    color: string,
  ): Node<IAutoMovieModelElement, D> => ({
    id,
    shape: { type: "loft", outer },
    color,
  });
  return {
    parts: [
      extrudedPart<D>(
        "body",
        bowedOutline(input, input.outline, input.ribs[0]),
        difference(depth, scaled(2, plate)),
        input.colors.rib,
        [bowedOutline(input, input.outline, input.ribs[1])],
      ),
      extrudedPart<D>("back", bowedOutline(input, input.outline, 1), plate, input.colors.back),
      extrudedPart<D>("belly", bowedOutline(input, input.outline, 1), plate, input.colors.belly, [
        opening(1),
        opening(-1),
      ]),
      loft("neckHeel", [
        level(share(input.heelFoot[0]), scaled(0.5, neckWidth), scaled(input.heelFoot[1], depth), scaled(input.heelFoot[2], depth)),
        level(alongNeck(input.heelMiddle[0]), scaled(0.5, neckWidth), scaled(input.heelMiddle[1], depth), scaled(input.heelMiddle[2], depth)),
        level(alongNeck(input.heelTop), scaled(0.5, neckWidth), neckHalf, neckZ(onNeck(difference<D>(1, input.heelTop)))),
      ], input.colors.back),
      loft("neck", [
        level(bodyLength, scaled(0.5, neckWidth), neckHalf, neckZ(onNeck(1))),
        level(alongNeck(1), scaled(scaled<D>(0.5, input.neckAtNut), neckWidth), neckHalf, neckZ(onNeck(0))),
      ], input.colors.back),
      loft("fingerboard", [
        level(
          difference(alongNeck(1), boardLength),
          scaled(scaled<D>(0.5, input.flare), neckWidth),
          scaled(0.5, boardThickness),
          boardZ(boardLength),
        ),
        level(
          alongNeck(1),
          scaled(0.5, neckWidth),
          scaled(0.5, boardThickness),
          boardZ(onNeck(0)),
        ),
      ], input.colors.board),
      boxPart<D>(
        "nut",
        neckWidth,
        scaled(input.nutLength, neckWidth),
        sum(boardThickness, scaled(input.nutRise, bridgeHeight)),
        input.colors.board,
      ),
      loft("pegbox", [
        level(alongNeck(1), scaled(scaled<D>(0.5, input.neckAtNut), neckWidth), neckHalf, neckZ(onNeck(0))),
        level(pegboxEnd, scaled(scaled<D>(0.5, input.pegboxTip[0]), neckWidth), scaled(scaled<D>(0.5, input.pegboxTip[1]), neckWidth), scroll.z),
      ], input.colors.back),
      roundPart<D>("scroll", scaled(input.scrollSize[0], neckWidth), scaled(input.scrollSize[1], neckWidth), input.colors.rib),
      roundPart<D>("scrollEyes", scaled(input.scrollEyes[0], neckWidth), scaled(input.scrollEyes[1], neckWidth), input.colors.back),
      loft("bridge", [
        ...bridge.slice(0, -1).map(({ up, wide, thick }) => upright(off(up), wide, thick)),
        upright(bridgeTop, saddle.wide, saddle.thick),
      ], input.colors.bridge),
      loft(
        "tailpiece",
        [lower, upper].map((end) =>
          level(share(end.up), scaled(scaled<D>(0.5, end.wide), spacing), plate, off(end.off))),
        input.colors.board,
      ),
      rodPart<D>(
        "tailGut",
        scaled(input.tailGut, stringRadius),
        lay(0, share(sum<D>(lower.up, input.tailGutTuck)), off(lower.off)),
        lay(0, share(scaled<D>(-1, input.tailGutBend[0])), scaled(input.tailGutBend[1], front)),
        input.colors.board,
        true,
      ),
      rodPart<D>(
        "tailGutEnd",
        scaled(input.tailGut, stringRadius),
        lay(0, share(scaled<D>(-1, input.tailGutBend[0])), scaled(input.tailGutBend[1], front)),
        lay(0, share(scaled<D>(-1, input.tailGutEnd)), 0),
        input.colors.board,
        true,
      ),
      ...strings.flatMap(({ id, across: place, beyond, side }) => {
        const wide = scaled(place, spacing);
        const close = scaled(place, nutSpacing);
        const { bridgeAt, nutAt } = endsOf(place);
        return [
          rodPart<D>(id, stringRadius, bridgeAt, nutAt, input.colors.string, false),
          rodPart<D>(
            `${id}Tail`,
            stringRadius,
            lay(wide, share(difference<D>(upper.up, input.tailGutTuck)), sum(off(upper.off), plate)),
            bridgeAt,
            input.colors.string,
            false,
          ),
          rodPart<D>(
            `${id}End`,
            stringRadius,
            nutAt,
            lay(
              scaled(0.5, close),
              sum(alongNeck(1), beyond),
              sum(pegboxZ(beyond), scaled(input.stringEnd, neckWidth)),
            ),
            input.colors.string,
            false,
          ),
          rodPart<D>(
            `${id}Peg`,
            scaled(input.pegRadius, neckWidth),
            pegAt(beyond, scaled(scaled(-1, scaled(input.pegReach[0], side)), neckWidth)),
            pegAt(beyond, scaled(scaled(input.pegReach[1], side), neckWidth)),
            input.colors.board,
            false,
          ),
          bevelledBlock<D>(
            `${id}PegHead`,
            {
              x: scaled(input.pegHead[0], neckWidth),
              y: scaled(input.pegHead[1], neckWidth),
              z: scaled(input.pegHead[2], neckWidth),
            },
            scaled(input.pegHeadBevel, neckWidth),
            input.colors.board,
          ),
        ];
      }),
    ],
    connections: [
      put("body", {}),
      put("back", { z: scaled(scaled<D>(0.5, difference<D>(input.plate, 1)), depth) }),
      put("belly", { z: scaled(scaled<D>(0.5, difference<D>(1, input.plate)), depth) }),
      ...["neckHeel", "neck", "fingerboard", "pegbox", "bridge", "tailpiece"].map((
        id,
      ) => put(id, {})),
      put("nut", { y: alongNeck(1), z: nutTop }, { align: { y: "min", z: "max" } }),
      put("scroll", scroll, across),
      put("scrollEyes", scroll, across),
      ...strings.map(({ id, beyond, side }) => ({
        parent: {
          part: null,
          offset: pegAt(beyond, scaled(scaled(input.pegHeadAt, side), neckWidth)),
          facing,
        },
        child: { part: `${id}PegHead` },
      })),
    ],
    joints: strings.map(({ id }) => ({
      // A peg turns alone. Its string stays drawn tight.
      id: `${id}Peg` as const,
      kind: "hinge" as const,
      endless: true as const,
      at: {
        part: `${id}Peg`,
        facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
      },
      carries: [`${id}Peg`, `${id}PegHead`],
      rides: null,
    })),
    relations: [
      { type: "apart", things: STRINGS.map(({ id }) => id), from: ["fingerboard"] },
    ],
    fits: [
      { parts: ["neckHeel", "body", "back", "belly"], depth: share(difference<D>(1, input.heelFoot[0])) },
      { parts: ["neckHeel", "neck"], depth: neckHalf },
      {
        parts: ["scroll", "scrollEyes"],
        depth: smaller(
          scaled(input.scrollSize[0], neckWidth),
          scaled(input.scrollEyes[0], neckWidth),
        ),
      },
      {
        enabled: { operator: ">", left: input.scrollSize[0], right: input.scrollBeyond },
        parts: ["scroll", "pegbox"],
        depth: scaled(difference<D>(input.scrollSize[0], input.scrollBeyond), neckWidth),
      },
      { parts: ["tailpiece", "tailGut"], depth: scaled(input.tailGut, stringRadius) },
      { parts: ["tailGut", "tailGutEnd"], depth: scaled(input.tailGut, stringRadius) },
      ...strings.flatMap(({ id }) => [
        { parts: [id, `${id}Tail`, "bridge"], depth: stringRadius },
        { parts: [`${id}Tail`, "tailpiece"], depth: stringRadius },
        { parts: [id, `${id}End`, "nut"], depth: stringRadius },
        { parts: [`${id}End`, "pegbox", `${id}Peg`], depth: stringRadius },
        {
          parts: [`${id}Peg`, "pegbox", `${id}PegHead`],
          depth: scaled(input.pegRadius, neckWidth),
        },
      ]),
    ],
    places: strings.map(({ id, across: place }): IAutoMovieModelDeclaration.IGroup<D> => {
      const { bridgeAt, nutAt } = endsOf(place);
      const to = { part: null, offset: nutAt };
      /** The string's middle this far along the instrument. */
      const on = (y: Bind<D>) => ({
        part: null,
        cast: {
          from: { part: null, offset: bridgeAt },
          toward: { to },
          stop: { plane: { part: null, offset: lay(0, y, 0), facing } },
        },
        axes: "model" as const,
        facing: { out, along: { to } },
      });
      return {
        count: { name: "stops", value: stops, least: 0, reason: "Each stop raises the pitch one semitone." },
        index: "stop",
        first: 1,
        extra: 1,
        beforeLast: {
          sites: [{
            id: `${id}Stop{stop}`,
            at: {
              ...on(alongNeck(1)),
              spread: {
                index: { dimension: "{stop}" },
                count: sum<never>(stops, 1),
                to: { part: null, offset: bridgeAt },
                space: { octave: 12 },
              },
            },
          }],
        },
        atLast: {
          sites: [{
            id: `${id}Bow`,
            at: on(sum(bridgeY, scaled(0.5, difference(sum(stop, neckLength), boardLength)))),
          }],
        },
      };
    }),
    nutTop,
    nutY: alongNeck(1),
    bridgeY,
    bridgeTop,
    stringZ: off(1),
    stringRadius,
    face,
  };
}

interface IBowed<D extends string>
  extends AutoMovieArchetypeCello.IBowedForm,
    Pick<AutoMovieArchetypeCello.IBuild, "outline" | "plate" | "soundHole" | "bridge" | "tailpiece"> {
  colors: Readonly<Record<AutoMovieArchetypeCello.BowedColored, string>>;
  bodyLength: Bind<D>;
  lowerBout: Bind<D>;
  waist: Bind<D>;
  upperBout: Bind<D>;

  /** From the back's outside to the belly's. */
  depth: Bind<D>;

  /** From the body's upper end down to the bridge. */
  stop: Bind<D>;

  /** From the body's upper end to the nut. */
  neckLength: Bind<D>;
  neckWidth: Bind<D>;

  /** Of the neck behind the board. */
  neckDepth: Bind<D>;
  boardThickness: Bind<D>;
  boardLength: Bind<D>;

  /** Width of the board's lower end, in neck widths. */
  flare: number;
  bridgeHeight: Bind<D>;

  /** Height over the belly at which the board's line meets the bridge. */
  projection: Bind<D>;

  /** Between neighbouring strings at the bridge and at the nut. */
  spacing: Bind<D>;
  nutSpacing: Bind<D>;

  /** Diameter of a string, in spacings at the bridge. */
  string: number;

  /** From the nut to the scroll, and how far back it leans over each metre. */
  pegboxLength: Bind<D>;
  pegboxLean: number;

  /** Each peg's distance beyond the nut, from the highest string's on. */
  pegs: readonly Bind<D>[];

  /** The side of `+X` the highest string lies on. */
  high: 1 | -1;

  /** A point of the instrument's axes as an offset in the model's. */
  lay: (
    x: Bind<D>,
    y: Bind<D>,
    z: Bind<D>,
  ) => IAutoMovieModelDeclaration.IBind<IAutoMovieVector3, D>;

  /** The way out of the belly in the model's axes. */
  out: IAutoMovieVector3;

  /** The instrument's axes in the model's: its `+Y` and `+X`. The same when absent. */
  facing?: IAutoMovieModelAnchor.IFacing;
}

interface IBowedBody<D extends string> {
  parts: readonly Node<IAutoMovieModelElement, D>[];
  connections: readonly Node<IAutoMovieModelConnection, D>[];
  joints: readonly Node<IAutoMovieModelJoint<`string${1 | 2 | 3 | 4}Peg`>, D>[];
  relations: readonly Node<IAutoMovieModelRelation<never>, D>[];
  fits: readonly Node<IAutoMovieModelFit, D>[];

  /**
   * Where a finger stops each string for each semitone above the open one, and
   * where the bow crosses it, midway between the bridge and the board's end.
   * Each has `+Y` out of the belly and `+X` along the string toward the nut.
   */
  places: readonly IAutoMovieModelDeclaration.IGroup<D>[];

  /** The nut's upper edge off the ribs' middle and its place along the instrument. */
  nutTop: Bind<D>;
  nutY: Bind<D>;

  /** Where the bridge stands, and its edge and the strings' middles on it. */
  bridgeY: Bind<D>;
  bridgeTop: Bind<D>;
  stringZ: Bind<D>;
  stringRadius: Bind<D>;

  /** The board's face this far below the nut. */
  face: (below: Bind<D>) => Bind<D>;
}
