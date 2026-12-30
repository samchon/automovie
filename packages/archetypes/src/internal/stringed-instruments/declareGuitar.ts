import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelElement,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieArchetypeGuitar } from "../../models/music/AutoMovieArchetypeGuitar";
import { chamferedSection } from "../authored-measures/chamferedSection";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { smaller } from "../authored-measures/smaller";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";
import { bevelledBlock } from "../device-parts/bevelledBlock";
import { boxPart } from "../device-parts/boxPart";
import { circleOutline } from "../device-parts/circleOutline";
import { extrudedPart } from "../device-parts/extrudedPart";
import { rodPart } from "../device-parts/rodPart";
import { roundPart } from "../device-parts/roundPart";
import type { InstrumentDimension } from "../instrument-construction/InstrumentDimension";
import { GUITAR_COLORS } from "./GUITAR_COLORS";
import { bowedOutline } from "./bowedOutline";
import { declareStrings } from "./declareStrings";

type Dimension = InstrumentDimension;
type Bind = IAutoMovieModelDeclaration.IBind<number, Dimension>;
type Anchor = IAutoMovieModelDeclaration.IBind<IAutoMovieModelAnchor, Dimension>;

/**
 * Each string's place across, in shares of the outer strings' span from the
 * middle toward the highest, and its post among the three on its side.
 */
const STRINGS = [
  { id: "string1", across: 0.5, side: 1, post: 0 },
  { id: "string2", across: 0.3, side: 1, post: 1 },
  { id: "string3", across: 0.1, side: 1, post: 2 },
  { id: "string4", across: -0.1, side: -1, post: 2 },
  { id: "string5", across: -0.3, side: -1, post: 1 },
  { id: "string6", across: -0.5, side: -1, post: 0 },
] as const;

/** The parts' own axes in the model's: their `+Y` along the neck, `+Z` up. */
const ALONG: IAutoMovieModelAnchor.IFacing = {
  out: { x: 1, y: 0, z: 0 },
  along: { x: 0, y: 0, z: 1 },
};

/**
 * A steel-string guitar lying on its back: the hollow body from its tail at
 * `-X` to the neck joint at the origin, the neck from there to the nut and the
 * headstock beyond, leaning back.
 *
 * The strings run over the frets from the nut to the saddle, higher at the
 * saddle. `fret<n>` is where a fingertip stops them behind the `n`th fret, midway to
 * fret `n - 1`: the frets are the equal-tempered stops of the scale length from
 * the nut. `string<m>Fret<n>` is the same place on one string.
 */
export function declareGuitar(
  params: AutoMovieArchetypeGuitar.IParams,
  build: AutoMovieArchetypeGuitar.IBuild,
  draw: IAutoMovieModelDraw<Dimension>,
): IAutoMovieModelDeclaration<AutoMovieArchetypeGuitar.Affordance, Dimension> {
  const colors = { ...GUITAR_COLORS, ...params.colors };
  const nut = quantity<Dimension>("nut");
  const saddle = quantity<Dimension>("saddle");
  const scale = quantity<Dimension>("scale");
  const bodyLength = quantity<Dimension>("bodyLength");
  const bodyWidth = quantity<Dimension>("bodyWidth");
  const bodyDepth = quantity<Dimension>("bodyDepth");
  const neckThickness = quantity<Dimension>("neckThickness");
  const reach = quantity<Dimension>("guitarNeckReach");
  const boardLength = quantity<Dimension>("guitarBoardLength");
  const playing = quantity<Dimension>("guitarFingerboardLength");
  const firstFret = quantity<Dimension>("guitarFirstFret");
  const high = params.handed === "left" ? -1 : 1;
  const board = scaled(build.board, neckThickness);
  const neckHalf = scaled<Dimension>(0.5, difference(neckThickness, board));
  /** Height of the board's face; the soundboard's is the body's depth. */
  const face = sum(bodyDepth, board);
  const fret = scaled(build.fret, nut);
  const span = scaled(build.strings.span, nut);
  /** Heights of the strings' undersides over the board's face. */
  const low = scaled(build.strings.nut, nut);
  const tall = scaled(build.strings.saddle, nut);
  const bridgeX = difference(reach, scale);
  const plate = scaled(build.plate, bodyDepth);
  const bridgeHigh = scaled(build.bridge.high, bodyDepth);
  const headWidth = scaled(params.headWidthRatio, nut);
  const thick = scaled(build.headstock.thick, neckThickness);
  const outline = (grow: Bind) =>
    bowedOutline<Dimension>(
      {
        bodyLength,
        lowerBout: bodyWidth,
        waist: scaled(build.waist, bodyWidth),
        upperBout: scaled(build.upperBout, bodyWidth),
      },
      build.outline,
      grow,
    );
  /** Half the board's width this far below the nut. */
  const halfAt = (below: Bind): Bind =>
    sum(scaled(0.5, nut), {
      operator: "*",
      left: {
        operator: "/",
        left: difference(quantity<Dimension>("guitarFingerboardMidWidth"), nut),
        right: reach,
      },
      right: below,
    });
  /** One section square to the neck, with its middle's height. */
  const section = (y: Bind, halfWidth: Bind, halfDepth: Bind, z: Bind) =>
    chamferedSection<Dimension>(
      "xz",
      y,
      halfWidth,
      halfDepth,
      scaled(build.sectionChamfer, {
        operator: "min",
        left: halfWidth,
        right: halfDepth,
      }),
      { x: 0, other: z },
    );
  const loft = (
    id: string,
    outer: readonly (readonly IAutoMovieModelDeclaration.IBind<IAutoMovieVector3, Dimension>[])[],
    color: string,
  ): IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, Dimension> => ({
    id,
    shape: { type: "loft", outer },
    color,
  });
  const put = (
    part: string,
    offset: IAutoMovieModelDeclaration.IBind<Partial<IAutoMovieVector3>, Dimension>,
    facing?: IAutoMovieModelAnchor.IFacing,
    child: Omit<IAutoMovieModelAnchor, "part"> = {},
  ): IAutoMovieModelDeclaration.INode<IAutoMovieModelConnection, Dimension> => ({
    parent: { part: null, offset, facing },
    child: { ...child, part },
  });
  const neckZ = difference(bodyDepth, neckHalf);
  const heelHalf = scaled(scaled<Dimension>(0.5, build.heel), bodyDepth);
  /** Height of the headstock's face this far beyond the nut. */
  const headFace = (beyond: Bind): Bind =>
    difference(bodyDepth, scaled(build.headstock.lean, beyond));
  const headSection = (beyond: Bind, halfWidth: Bind) =>
    section(
      sum(reach, beyond),
      halfWidth,
      scaled(0.5, thick),
      difference(headFace(beyond), scaled(0.5, thick)),
    );
  const strings = STRINGS.map((string, index) => {
    const radius = scaled<Dimension>(scaled<Dimension>(0.5, build.strings.gauges[index]!), nut);
    const beyond = scaled<Dimension>(build.pegs.along[string.post]!, params.head);
    const side = scaled<Dimension>(high, string.side);
    return { ...string, radius, beyond, side, across: scaled<Dimension>(high, string.across) };
  });
  const tunerY = (beyond: Bind): Bind =>
    difference(headFace(beyond), sum(thick, scaled(build.postRadius, nut)));
  /** A point between the outer strings, which lie at -1 and 1, at the nut or the saddle, from the neck's own top at the nut. */
  const edge = (side: Bind, end: "nut" | "saddle"): Anchor => ({
    part: "neck",
    align: { x: "center", y: "max", z: "max" },
    offset: end === "nut"
      ? { x: scaled(scaled<Dimension>(0.5, side), span), z: sum(board, low) }
      : {
          x: scaled(scaled<Dimension>(0.5, side), saddle),
          y: scaled(-1, scale),
          z: sum(board, tall),
        },
  });
  /** Where that line of the strings passes over a fret's place. */
  const cross = (side: Bind): Anchor => ({
    part: null,
    cast: {
      from: edge(side, "nut"),
      toward: { to: edge(side, "saddle") },
      stop: { plane: { part: null, turn: { z: -90 } } },
    },
  });
  const heelSide: Anchor = {
    part: "neckHeel",
    align: { x: high === 1 ? "min" : "max", y: "min", z: "center" },
    offset: { y: scaled(build.heelButtonUp, reach) },
    facing: { out: { x: -high, y: 0, z: 0 }, along: { x: 0, y: 1, z: 0 } },
  };
  const tail: Anchor = {
    part: "body",
    align: { y: "min" },
    facing: { out: { x: 0, y: -1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
  };
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "instrument",
    name: "guitar",
    draw,
    parts: [
      extrudedPart<Dimension>(
        "body",
        outline(1),
        difference(bodyDepth, scaled(2, plate)),
        colors.side,
        [outline(difference<Dimension>(1, scaled<Dimension>(2, build.side)))],
      ),
      extrudedPart<Dimension>("back", outline(1), plate, colors.side),
      extrudedPart<Dimension>("belly", outline(1), plate, colors.top, [
        circleOutline(scaled(scaled<Dimension>(0.5, build.soundHole.wide), bodyWidth), {
          x: 0,
          y: scaled(build.soundHole.up, bodyLength),
        }),
      ]),
      loft("neckHeel", [
        section(scaled(scaled<Dimension>(-1, build.heelFoot), bodyLength), halfAt(reach), heelHalf, difference(bodyDepth, heelHalf)),
        section(
          scaled(build.heelMiddle[0], reach),
          halfAt(reach),
          scaled(build.heelMiddle[1], heelHalf),
          difference(bodyDepth, scaled(build.heelMiddle[1], heelHalf)),
        ),
        section(scaled(build.heelTop, reach), halfAt(scaled(difference<Dimension>(1, build.heelTop), reach)), neckHalf, neckZ),
      ], colors.neck),
      loft("neck", [
        section(0, halfAt(reach), neckHalf, neckZ),
        section(reach, halfAt(0), neckHalf, neckZ),
      ], colors.neck),
      loft("fingerboard", [
        section(difference(reach, boardLength), halfAt(boardLength), scaled(0.5, board), sum(bodyDepth, scaled(0.5, board))),
        section(reach, halfAt(0), scaled(0.5, board), sum(bodyDepth, scaled(0.5, board))),
      ], colors.board),
      rodPart<Dimension>("fretWire", fret, { z: scaled(-0.5, nut) }, { z: scaled(0.5, nut) }, colors.metal, false),
      boxPart<Dimension>("nut", scaled(build.nutLength, nut), sum(board, low), nut, colors.bone),
      loft("headstock", [
        headSection(0, scaled(0.5, nut)),
        headSection(scaled<Dimension>(build.headTaper, params.head), scaled(0.5, headWidth)),
        headSection(params.head, scaled(0.5, headWidth)),
      ], colors.neck),
      bevelledBlock<Dimension>(
        "bridge",
        {
          x: scaled(build.bridge.broad, bodyLength),
          y: bridgeHigh,
          z: scaled(build.bridge.long, bodyWidth),
        },
        scaled(build.bridgeBevel, bridgeHigh),
        colors.board,
      ),
      boxPart<Dimension>(
        "saddle",
        scaled(scaled<Dimension>(build.saddleSize[0], build.bridge.broad), bodyLength),
        sum(board, tall),
        scaled(build.saddleSize[1], saddle),
        colors.bone,
      ),
      roundPart<Dimension>("tailButton", scaled(build.strapButton[0], nut), scaled(build.strapButton[1], nut), colors.bone),
      roundPart<Dimension>("heelButton", scaled(build.strapButton[0], nut), scaled(build.strapButton[1], nut), colors.bone),
      ...strings.flatMap(({ id, across, radius, beyond, side }) => {
        const height = (under: Bind): Bind => sum(face, sum(under, radius));
        const atNut = { x: reach, y: height(low), z: scaled(across, span) };
        const atSaddle = { x: bridgeX, y: height(tall), z: scaled(across, saddle) };
        const post = scaled(scaled(build.pegs.across, side), headWidth);
        const x = sum(reach, beyond);
        const y = tunerY(beyond);
        return [
          rodPart<Dimension>(id, radius, atSaddle, atNut, colors.metal, false),
          rodPart<Dimension>(
            `${id}Tail`,
            radius,
            {
              x: difference(bridgeX, scaled(scaled<Dimension>(build.stringTail[0], build.bridge.broad), bodyLength)),
              y: sum(bodyDepth, scaled(build.stringTail[1], bridgeHigh)),
              z: atSaddle.z,
            },
            atSaddle,
            colors.metal,
            false,
          ),
          rodPart<Dimension>(
            `${id}End`,
            radius,
            atNut,
            { x, y: sum(headFace(beyond), scaled(build.postRise[0], nut)), z: difference(post, scaled(scaled(build.postRadius, side), nut)) },
            colors.metal,
            false,
          ),
          rodPart<Dimension>(
            `${id}Post`,
            scaled(build.postRadius, nut),
            { x, y, z: post },
            { x, y: sum(headFace(beyond), scaled(build.postRise[1], nut)), z: post },
            colors.metal,
            false,
          ),
          boxPart<Dimension>(`${id}Gear`, scaled(build.gear[0], nut), scaled(build.gear[1], nut), scaled(build.gear[2], nut), colors.metal),
          rodPart<Dimension>(
            `${id}Peg`,
            scaled(build.pegRadius, nut),
            { x, y, z: post },
            { x, y, z: sum(scaled(scaled<Dimension>(0.5, side), headWidth), scaled(scaled(build.pegReach[0], side), nut)) },
            colors.metal,
            false,
          ),
          bevelledBlock<Dimension>(
            `${id}PegHead`,
            { x: scaled(build.pegHead[0], nut), y: scaled(build.pegHead[1], nut), z: scaled(build.pegHead[2], nut) },
            scaled(build.pegHeadBevel, nut),
            colors.metal,
          ),
        ];
      }),
    ],
    connections: [
      put("body", { x: scaled(-1, bodyLength), y: scaled(0.5, bodyDepth) }, ALONG),
      put("back", { x: scaled(-1, bodyLength), y: scaled(0.5, plate) }, ALONG),
      put("belly", { x: scaled(-1, bodyLength), y: difference(bodyDepth, scaled(0.5, plate)) }, ALONG),
      ...["neckHeel", "neck", "fingerboard", "headstock"].map((id) => put(id, {}, ALONG)),
      put("nut", { x: reach, y: bodyDepth }, undefined, { align: { x: "min", y: "min" } }),
      put(
        "bridge",
        { x: difference(bridgeX, scaled(scaled<Dimension>(build.bridgeAhead, build.bridge.broad), bodyLength)), y: bodyDepth },
        undefined,
        { align: { y: "min" } },
      ),
      put("saddle", { x: bridgeX, y: bodyDepth }, undefined, { align: { y: "min" } }),
      { parent: tail, child: { part: "tailButton" } },
      { parent: heelSide, child: { part: "heelButton" } },
      ...strings.flatMap(({ id, beyond, side }) => [
        put(`${id}Gear`, {
          x: sum(reach, beyond),
          y: tunerY(beyond),
          z: scaled(scaled(build.pegs.across, side), headWidth),
        }),
        put(`${id}PegHead`, {
          x: sum(reach, beyond),
          y: tunerY(beyond),
          z: sum(scaled(scaled<Dimension>(0.5, side), headWidth), scaled(scaled(build.pegReach[1], side), nut)),
        }),
      ]),
    ],
    relations: [
      { type: "apart", things: STRINGS.map(({ id }) => id), from: ["fingerboard"] },
      { type: "apart", things: STRINGS.map(({ id }) => id), from: ["fretWire"] },
      { type: "apart", things: STRINGS.map(({ id }) => id), from: STRINGS.map((
        { id },
      ) => id) },
      ...STRINGS.map(({ id }) => ({
        type: "apart" as const,
        things: [`${id}End`],
        from: STRINGS.filter((other) => other.id !== id).map((other) => `${other.id}Post`),
      })),
      { type: "apart", things: ["bridge"], from: ["fingerboard"] },
      { type: "on", things: ["bridge"], of: "belly" },
      { type: "above", things: ["headstock", ...STRINGS.map(({ id }) => `${id}PegHead`)] },
    ],
    fits: [
      { parts: ["neckHeel", "body", "back", "belly"], depth: scaled(build.heelFoot, bodyLength) },
      { parts: ["neckHeel", "neck"], depth: neckHalf },
      {
        parts: ["bridge", "saddle"],
        depth: scaled(scaled<Dimension>(0.5, scaled<Dimension>(build.saddleSize[0], build.bridge.broad)), bodyLength),
      },
      { parts: ["fingerboard", "fretWire"], depth: fret },
      ...strings.flatMap(({ id, radius }) => [
        { parts: [`${id}Post`, "headstock", `${id}Gear`], depth: scaled(build.postRadius, nut) },
        { parts: [`${id}Peg`, `${id}Gear`, `${id}PegHead`], depth: scaled(build.pegRadius, nut) },
        {
          parts: [`${id}Peg`, `${id}Post`],
          depth: smaller(scaled(build.pegRadius, nut), scaled(build.postRadius, nut)),
        },
        { parts: [`${id}Tail`, "bridge"], depth: radius },
        { parts: [id, `${id}Tail`, "saddle"], depth: radius },
        { parts: [id, `${id}End`, "nut"], depth: radius },
        { parts: [`${id}End`, `${id}Post`], depth: radius },
      ]),
    ],
    joints: STRINGS.map(({ id }) => ({
      // A peg turns alone. Its post stands still and its string stays drawn tight.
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
    groups: [
      declareStrings<Dimension>(
        6,
        { at: { part: null, offset: { x: reach, y: sum(face, low) } }, span },
        { at: { part: null, offset: { x: bridgeX, y: sum(face, tall) } }, span: saddle },
        params.handed,
      ),
    ],
    sites: touching([
      {
        id: "lap",
        materialPart: "body",
        at: {
          part: null,
          offset: {
            x: scaled(difference<Dimension>(build.lapStation, 1), bodyLength),
            y: scaled(0.5, bodyDepth),
            z: scaled(scaled<Dimension>(0.5, scaled<Dimension>(high, build.waist)), bodyWidth),
          },
          facing: { out: { x: 0, y: 0, z: high }, along: "x" },
        },
        width: scaled(build.lapContact, bodyLength),
        depth: bodyDepth,
      },
      { id: "strapTail", materialPart: "tailButton", at: tail },
      { id: "strapHeel", materialPart: "heelButton", at: heelSide },
      {
        id: "neck",
        symmetry: "half",
        at: {
          part: "neck",
          align: { x: "center", y: "center", z: "max" },
          offset: { z: board },
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 0, y: 1, z: 0 } },
        },
        length: reach,
      },
      {
        id: "body",
        materialPart: "belly",
        at: {
          part: null,
          offset: {
            x: scaled(-0.5, playing),
            // The strings' height at the middle of this length.
            y: sum(face, sum(low, {
              operator: "*",
              left: difference(tall, low),
              right: { operator: "/", left: sum(reach, scaled(0.5, playing)), right: scale },
            })),
          },
        },
        width: playing,
        depth: saddle,
      },
    ]),
    repeats: [
      {
        parts: ["fretWire"],
        at: { part: null, offset: { x: difference(reach, firstFret), y: face }, turn: { y: 180 } },
        course: {
          type: "line",
          along: "x",
          align: "min",
          length: difference(scale, firstFret),
          space: { octave: 12 },
        },
        count: build.frets,
        first: 1,
      },
      {
        sites: touching([
          {
            id: "fret",
            symmetry: "half",
            at: {
              part: null,
              facing: {
                out: { x: 0, y: 1, z: 0 },
                along: { x: 0, y: 0, z: -1 },
              },
            },
            length: { between: [cross(1), cross(-1)] },
          },
          ...strings.map(({ id, across }) => ({
            id: `${id}Fret` as const,
            at: {
              ...cross(scaled(2, across)),
              axes: "model" as const,
              facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
            },
          })),
        ]),
        at: {
          part: null,
          offset: {
            x: difference(reach, quantity<Dimension>("guitarFretStart")),
            y: sum(face, fret),
          },
          turn: { y: 180 },
        },
        course: {
          type: "line",
          along: "x",
          align: "min",
          length: quantity<Dimension>("guitarFretSpan"),
          space: { octave: 12 },
        },
        count: build.frets,
        first: 1,
      },
    ],
    physics: { mass: quantity<Dimension>("mass"), material: "composite", acoustic: "wood" },
  };
}
