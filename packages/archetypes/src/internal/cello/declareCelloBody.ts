import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeCello } from "../../models/music/AutoMovieArchetypeCello";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";
import { placeAt } from "../device-parts/placeAt";
import { rodPart } from "../device-parts/rodPart";
import { roundPart } from "../device-parts/roundPart";
import { buildBowed } from "../stringed-instruments/buildBowed";
import { CELLO_BUILD } from "./CELLO_BUILD";

type Dimension = AutoMovieArchetypeCello.Dimension;

const STRINGS = ["string1", "string2", "string3", "string4"] as const;

/**
 * A cello standing on its endpin, belly toward `+Z`, the player behind it. The
 * highest string is on `+X`, the player's left. The strings run from the
 * tailpiece over the bridge and the nut to the pegs. The fingerboard and the
 * neck behind it lean back on one straight line, which runs from the nut to the
 * fingerboard's projection on the bridge. The pegs turn in the pegbox. The
 * endpin slides up into the body once the thumb screw on the player's right is
 * loose, and stays where it is when the screw is turned back.
 */
export function declareCelloBody(
  params: AutoMovieArchetypeCello.ICelloParams,
  draw: IAutoMovieModelDraw<Dimension>,
): IAutoMovieModelDeclaration<AutoMovieArchetypeCello.Affordance, Dimension> {
  const build = { ...CELLO_BUILD, ...params.build };
  const { outline, neck, bridge } = build;
  const saddle = bridge[bridge.length - 1]!;
  const bodyLength = quantity<Dimension>("bodyLength");
  const upperBout = quantity<Dimension>("upperBout");
  const bodyDepth = quantity<Dimension>("bodyDepth");
  const neckLength = quantity<Dimension>("neckLength");
  const neckWidth = quantity<Dimension>("neckWidth");
  const endpinLength = quantity<Dimension>("endpinLength");
  const bridgeHeight = quantity<Dimension>("bridgeHeight");
  const stringSpacing = quantity<Dimension>("stringSpacing");
  const share = (value: number) => scaled(value, bodyLength);
  const up = (value: number) => sum(endpinLength, share(value));
  const body = buildBowed<Dimension>({
    ...build,
    bodyLength,
    lowerBout: quantity<Dimension>("lowerBout"),
    waist: quantity<Dimension>("waist"),
    upperBout,
    depth: bodyDepth,
    stop: quantity<Dimension>("bodyStop"),
    neckLength,
    neckWidth,
    neckDepth: scaled(neck.depth, neckWidth),
    boardThickness: scaled(neck.board, neckWidth),
    boardLength: quantity<Dimension>("boardLength"),
    flare: neck.flare,
    bridgeHeight,
    projection: quantity<Dimension>("projection"),
    spacing: stringSpacing,
    nutSpacing: scaled(build.strings.nut, stringSpacing),
    string: build.strings.thick,
    pegboxLength: scaled(build.pegbox, neckLength),
    pegs: build.pegs.along.map((beyond) => scaled(beyond, neckLength)),
    turn: build.pegs.turn,
    high: 1,
    lay: (x, y, z) => ({ x, y: sum(endpinLength, y), z }),
  });
  const { face, bridgeTop, stringRadius } = body;
  const { screw } = build.endpin;
  const screwRadius = scaled(screw.thick / 2, stringSpacing);
  const screwEnd = scaled(-build.endButton[1] - screw.reach, stringSpacing);
  const screwAt = up(-build.endButton[0] / 2);
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "cello",
    name: "cello",
    draw,
    stands: true,
    parts: [
      ...body.parts,
      rodPart(
        "endpin",
        scaled(build.endpin.thick / 2, stringSpacing),
        {},
        { y: up(build.endpinTuck) },
        build.endpinColor,
        false,
      ),
      roundPart(
        "endButton",
        scaled(build.endButton[1], stringSpacing),
        share(build.endButton[0]),
        build.boardColor,
        scaled((build.endButtonBore / 2) * build.endpin.thick, stringSpacing),
      ),
      rodPart(
        "endpinScrew",
        screwRadius,
        { x: scaled(-build.endButton[1], stringSpacing), y: screwAt },
        { x: screwEnd, y: screwAt },
        build.endpinColor,
        false,
      ),
      rodPart(
        "endpinWing",
        screwRadius,
        { x: screwEnd, y: sum(screwAt, scaled(-screw.wing / 2, stringSpacing)) },
        { x: screwEnd, y: sum(screwAt, scaled(screw.wing / 2, stringSpacing)) },
        build.endpinColor,
        true,
      ),
    ],
    connections: [
      ...body.connections,
      placeAt("endButton", { y: up(-build.endButton[0] / 2) }),
    ],
    relations: [
      ...body.relations,
      { type: "inside", things: [{ part: "endpin", end: "y-max" }], of: "body" },
    ],
    joints: [
      ...body.joints,
      {
        id: "endpinDraw",
        kind: "slider",
        at: {
          part: "endpin",
          axes: "model",
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 0, y: 1, z: 0 } },
        },
        travel: scaled(build.endpin.draw, endpinLength),
        carries: ["endpin"],
        rides: null,
      },
      {
        id: "endpinScrew",
        kind: "knob",
        at: {
          part: "endpinScrew",
          align: { y: "max" },
          axes: "model",
          facing: { out: { x: -1, y: 0, z: 0 }, along: { x: 0, y: 1, z: 0 } },
        },
        travel: screw.turn,
        carries: ["endpinScrew", "endpinWing"],
        rides: null,
      },
    ],
    sites: touching([
      {
        id: "endpin",
        kind: "socket",
        direction: "along",
        at: {
          part: "endpin",
          align: { y: "min" },
          facing: { out: { x: 0, y: -1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
        rides: "endpinDraw",
      },
      ...(
        [
          { id: "upperBoutLeft", side: 1 },
          { id: "upperBoutRight", side: -1 },
        ] as const
      ).map(({ id, side }) => ({
        id,
        kind: "surface" as const,
        direction: "normal" as const,
        at: {
          part: "body",
          offset: { x: scaled(0.5 * side, upperBout), y: share(1 - outline.upper) },
          facing: { out: { x: side, y: 0, z: 0 }, along: { x: 0, y: 1, z: 0 } },
        },
        width: share(build.kneeContact),
        depth: bodyDepth,
      })),
      {
        id: "chestContact",
        kind: "surface",
        direction: "normal",
        at: {
          part: "back",
          align: { z: "min" },
          offset: { y: share(build.chestContact[1]) },
          facing: { out: { x: 0, y: 0, z: -1 }, along: { x: 1, y: 0, z: 0 } },
        },
        width: scaled(build.chestContact[0], upperBout),
        depth: share(build.kneeContact),
      },
      {
        id: "neck",
        kind: "handle",
        symmetry: "none",
        at: {
          part: "neck",
          align: { x: "center", y: "center", z: "center" },
          facing: { out: { x: 0, y: 0, z: -1 }, along: { x: 0, y: 1, z: 0 } },
        },
        grip: "precision",
        aperture: scaled(build.neckContact[0], neckWidth),
        length: scaled(build.neckContact[1], neckLength),
      },
      {
        id: "fingerboard",
        kind: "surface",
        direction: "normal",
        at: {
          part: "fingerboard",
          offset: {
            y: sum(bodyLength, scaled(0.5, neckLength)),
            z: face(scaled(0.5, neckLength)),
          },
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 1, y: 0, z: 0 } },
        },
        width: neckWidth,
        depth: neckLength,
      },
      {
        id: "bridge",
        kind: "surface",
        direction: "normal",
        at: {
          part: "bridge",
          offset: { y: body.bridgeY, z: bridgeTop },
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 1, y: 0, z: 0 } },
        },
        width: scaled(saddle.wide, stringSpacing),
        depth: scaled(saddle.thick, bridgeHeight),
      },
      ...STRINGS.map((id) => ({
        id,
        kind: "bar" as const,
        symmetry: "none" as const,
        at: {
          part: id,
          align: { y: "center" as const },
          axes: "model" as const,
          facing: { out: { x: 0, y: 0, z: 1 }, along: "y" as const },
        },
        grip: "precision" as const,
        aperture: scaled(2, stringRadius),
        length: { part: id },
      })),
    ]),
    rig: {
      couplings: [
        {
          type: "latch",
          id: "endpinClamp",
          locked: { of: "endpinDraw" },
          by: { of: "endpinScrew" },
          free: { least: screw.turn, most: screw.turn },
        },
      ],
    },
    physics: { mass: quantity<Dimension>("mass"), material: "wood" },
  };
}
