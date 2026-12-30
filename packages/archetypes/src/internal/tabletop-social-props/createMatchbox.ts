import type {
  IAutoMovieCountedGroup,
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
} from "@automovie/interface";

import type { AutoMovieArchetypeTabletopSocialProps } from "../../models/props/household/AutoMovieArchetypeTabletopSocialProps";
import { MOST_COPIES } from "../authored-measures/MOST_COPIES";
import { SURFACE_ROUGHNESS } from "../authored-measures/SURFACE_ROUGHNESS";
import { countLimit } from "../authored-measures/countLimit";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";
import { TABLETOP_SOCIAL_PROPS_COLORS } from "./TABLETOP_SOCIAL_PROPS_COLORS";
import { TABLETOP_SOCIAL_PROPS_OPTIONS } from "./TABLETOP_SOCIAL_PROPS_OPTIONS";
import { TABLETOP_SOCIAL_PROPS_REFERENCE } from "./TABLETOP_SOCIAL_PROPS_REFERENCE";
import { TABLETOP_SOCIAL_PROPS_UNITS } from "./TABLETOP_SOCIAL_PROPS_UNITS";
import { declareMatch } from "./declareMatch";

/**
 * A box of matches lying flat along `+Z`: an open-ended sleeve with a striking
 * strip on each side, a tray that slides out of its front, and a layer of
 * matches side by side in the tray.
 */
export function createMatchbox(
  params: AutoMovieArchetypeTabletopSocialProps.IMatchboxParams,
  seed?: number,
): IAutoMovieModelDeclaration<Affordance, Dimension> {
  const { kind: _kind, location, id, matches, head, ...fixed } = params;
  const { play, strikeLength, strikeThickness } =
    TABLETOP_SOCIAL_PROPS_REFERENCE.matchbox;
  const painted = { ...TABLETOP_SOCIAL_PROPS_COLORS, ...params.colors };
  const width = { dimension: "width" } as const;
  const height = { dimension: "height" } as const;
  const length = { dimension: "length" } as const;
  const wall = { dimension: "wall" } as const;
  // What the tray keeps from the sleeve beside and above it.
  const free = { dimension: "play" } as const;
  const strike = { dimension: "strikeLength" } as const;
  const trayTravel = { dimension: "trayTravel" } as const;
  const headDiameter = { dimension: "headDiameter" } as const;
  const mass = { dimension: "mass" } as const;

  const halfWidth = scaled(0.5, width);
  const sleeveHalf = difference(halfWidth, wall);
  const sleeveTop = difference(height, wall);
  const trayHalf = difference(sleeveHalf, free);
  const trayInner = difference(trayHalf, wall);
  const trayTop = difference(sleeveTop, free);
  const trayFloor = scaled(2, wall);
  const innerLength = difference(length, scaled(2, wall));
  const endShift = scaled(0.5, difference(length, wall));

  const rectangle = (
    half: Value,
    low: Value,
    high: Value,
  ): readonly Corner[] => [
    { x: scaled(-1, half), y: low },
    { x: half, y: low },
    { x: half, y: high },
    { x: scaled(-1, half), y: high },
  ];
  const end = (name: string): Node<IAutoMovieModelElement> => ({
    id: name,
    shape: {
      type: "extrusion",
      outer: rectangle(trayHalf, wall, trayTop),
      depth: wall,
    },
    color: painted.tray,
    roughness: SURFACE_ROUGHNESS.bareCard,
  });
  const strip = (name: string): Node<IAutoMovieModelElement> => ({
    id: name,
    shape: {
      type: "box",
      width: { dimension: "strikeThickness" },
      height: difference(height, scaled(2, wall)),
      depth: strike,
    },
    color: painted.strike,
    roughness: SURFACE_ROUGHNESS.strikingSurface,
  });
  const seat = (name: string, z: Value): Node<IAutoMovieModelConnection> => ({
    parent: { part: null, offset: { z } },
    child: { part: name, align: { z: "center" } },
  });
  const stick = (
    name: string,
    side: 1 | -1,
  ): Node<IAutoMovieModelConnection> => ({
    parent: {
      part: null,
      offset: { x: scaled(side, halfWidth), y: scaled(0.5, height) },
    },
    child: { part: name, align: { x: side === 1 ? "min" : "max" } },
  });
  const count = {
    name: "matches", value: matches, least: 0, most: MOST_COPIES,
    reason: "A box holds whole matches.",
  };
  const match = declareMatch<IAutoMovieCountedGroup.Index>(
    "match{match}",
    "matchHead{match}",
    {
      spread: {
        index: { dimension: "{match}" },
        count: matches,
        course: {
          type: "line",
          along: "x",
          align: "center",
          length: scaled(2, trayInner),
          space: "around",
        },
      },
    },
    sum(trayFloor, scaled(0.5, headDiameter)),
    params.colors,
    head,
  );
  const inside = (layerTop: Value) => touching([
    {
      id: "trayInside",
      at: { part: "trayBody", offset: { y: layerTop } },
      width: scaled(2, trayInner),
      depth: innerLength,
      height: difference(trayTop, layerTop),
      gate: "tray",
      retention: "lid-closed",
    },
  ]);

  return {
    type: "model",
    location,
    id: id ?? "matchbox",
    name: "matchbox",
    draw: {
      family: "tabletopSocialProps",
      units: TABLETOP_SOCIAL_PROPS_UNITS,
      seed,
      fixed: { play, strikeLength, strikeThickness, matches, ...fixed },
      limits: { matches: countLimit<Dimension>(count.least, count.reason, count.most) },
      choices: {
        kind: { value: "matchbox", options: TABLETOP_SOCIAL_PROPS_OPTIONS },
      },
      // The matches stay in the tray and the tray in the sleeve over the whole
      // draw by these sums of sizes.
      constraints: [
        ...(matches === 0 ? [] : [
          {
            requires: [count],
            terms: { length: 1, wall: -2, stickLength: -1 },
            minimum: 0,
            reason: "The matches lie inside the tray's ends.",
          },
          {
            requires: [count],
            terms: { height: 1, wall: -3, play: -1, headDiameter: -1 },
            minimum: 0,
            reason: "The match heads fit under the sleeve.",
          },
          {
            requires: [count],
            terms: { width: 1, wall: -4, play: -2, headDiameter: scaled<never>(-1, matches) },
            minimum: 0,
            reason: "The match heads fit side by side in the tray.",
          },
          {
            requires: [count],
            terms: { stickLength: 1, headLength: -1 },
            minimum: 0,
            reason: "The head covers an end of the stick.",
          },
          {
            requires: [count],
            terms: { headDiameter: 1, stickWidth: -1 },
            minimum: 0,
            reason: "The head is dipped round the end of the stick.",
          },
        ]),
        {
          terms: { length: 1, trayTravel: -1 },
          minimum: 0,
          reason: "The tray stays in the sleeve when drawn.",
        },
      ],
    },
    relations: [{ type: "on", things: ["strikeStrip", "strikeStripFar"], of: "sleeve" }],
    parts: [
      {
        id: "sleeve",
        shape: {
          type: "extrusion",
          outer: rectangle(halfWidth, 0, height),
          holes: [rectangle(sleeveHalf, wall, sleeveTop)],
          depth: length,
        },
        color: painted.sleeve,
        roughness: SURFACE_ROUGHNESS.printedCard,
      },
      {
        id: "trayBody",
        shape: {
          type: "extrusion",
          outer: [
            { x: scaled(-1, trayHalf), y: wall },
            { x: trayHalf, y: wall },
            { x: trayHalf, y: trayTop },
            { x: trayInner, y: trayTop },
            { x: trayInner, y: trayFloor },
            { x: scaled(-1, trayInner), y: trayFloor },
            { x: scaled(-1, trayInner), y: trayTop },
            { x: scaled(-1, trayHalf), y: trayTop },
          ],
          depth: innerLength,
        },
        color: painted.tray,
        roughness: SURFACE_ROUGHNESS.bareCard,
      },
      end("trayFront"),
      end("trayBack"),
      strip("strikeStrip"),
      strip("strikeStripFar"),
    ],
    connections: [
      seat("trayFront", endShift),
      seat("trayBack", scaled(-1, endShift)),
      stick("strikeStrip", 1),
      stick("strikeStripFar", -1),
    ],
    groups: [{
      index: "match",
      count,
      empty: { sites: inside(trayFloor) },
      atFirst: { sites: inside(sum(trayFloor, headDiameter)) },
      each: {
        ...match,
        carries: { tray: ["match{match}", "matchHead{match}"] },
      },
    }],
    joints: [
      {
        id: "tray",
        kind: "slider",
        at: {
          part: null,
          offset: { y: trayFloor },
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        travel: trayTravel,
        carries: [
          "trayBody",
          "trayFront",
          "trayBack",
        ],
      },
    ],
    sites: touching([
      {
        id: "sleeve",
        symmetry: "half",
        at: {
          part: "sleeve",
          align: { y: "center", z: "center" },
          axes: "model",
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        aperture: width,
        length,
      },
      {
        id: "trayPush",
        symmetry: "none",
        at: {
          part: "trayBack",
          align: { y: "center", z: "min" },
          axes: "model",
          facing: { out: { x: 0, y: 0, z: -1 }, along: { x: 1, y: 0, z: 0 } },
        },
        width: scaled(2, trayHalf),
        depth: difference(trayTop, wall),
      },
      {
        id: "strikeStrip",
        symmetry: "none",
        at: {
          part: "strikeStrip",
          align: { x: "max", y: "center", z: "center" },
          axes: "model",
          facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        width: strike,
        depth: difference(height, scaled(2, wall)),
      },
    ]),
    stands: true,
    physics: { mass, material: "paper" },
  };
}
type Affordance = AutoMovieArchetypeTabletopSocialProps.Affordance;
type Dimension = AutoMovieArchetypeTabletopSocialProps.Dimension;
type Value = IAutoMovieModelDeclaration.IBind<number, Dimension>;
type Corner = Readonly<{ x: Value; y: Value }>;

type Node<Element> = IAutoMovieModelDeclaration.INode<Element, Dimension>;
