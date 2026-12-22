import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
} from "@automovie/interface";

import type { AutoMovieArchetypeTabletopSocialProps } from "../../models/props/household/AutoMovieArchetypeTabletopSocialProps";
import { add, mul, sub } from "../hobby-geometry/hobbyGeometry";
import { TABLETOP_SOCIAL_PROPS_BANDS } from "./TABLETOP_SOCIAL_PROPS_BANDS";
import { TABLETOP_SOCIAL_PROPS_OPTIONS } from "./TABLETOP_SOCIAL_PROPS_OPTIONS";
import { TABLETOP_SOCIAL_PROPS_UNITS } from "./TABLETOP_SOCIAL_PROPS_UNITS";

type Affordance = AutoMovieArchetypeTabletopSocialProps.Affordance;
type Dimension = AutoMovieArchetypeTabletopSocialProps.Dimension;
type Value = IAutoMovieModelDeclaration.IBind<number, Dimension>;
type Ring = readonly Readonly<{ x: Value; y: Value }>[];
type Node<Element> = IAutoMovieModelDeclaration.INode<Element, Dimension>;

const CARD: string = "#b83c2e";
const BOARD: string = "#d9c7a0";

/** A rectangle in the X-Y plane between two half widths and two heights. */
function rectangle(half: Value, low: Value, high: Value): Ring {
  const left: Value = mul(-1, half);
  return [
    { x: left, y: low },
    { x: half, y: low },
    { x: half, y: high },
    { x: left, y: high },
  ];
}

/**
 * A box of matches lying flat along `+Z`: an open-ended sleeve, a drawer that
 * slides out of its front, one match in the drawer and a striking strip on the
 * sleeve's `+X` side.
 */
export function createMatchbox(
  params: AutoMovieArchetypeTabletopSocialProps.IMatchboxParams,
  seed?: number,
): IAutoMovieModelDeclaration<Affordance, Dimension> {
  const { kind: _kind, location, id, ...fixed } = params;
  const width = { dimension: "width" } as const;
  const height = { dimension: "height" } as const;
  const length = { dimension: "length" } as const;
  const wall = { dimension: "wall" } as const;
  const trayTravel = { dimension: "trayTravel" } as const;
  const stickLength = { dimension: "stickLength" } as const;
  const stickWidth = { dimension: "stickWidth" } as const;
  const headLength = { dimension: "headLength" } as const;
  const headDiameter = { dimension: "headDiameter" } as const;
  const mass = { dimension: "mass" } as const;

  const halfWidth = mul(0.5, width);
  const sleeveHole = sub(halfWidth, wall);
  const trayHalf = sleeveHole;
  const trayInner = sub(trayHalf, wall);
  const trayTop = sub(height, wall);
  const trayFloor = mul(2, wall);
  const endShift = mul(0.5, sub(length, wall));
  const headRadius = mul(0.5, headDiameter);
  const matchHeight = add(trayFloor, headRadius);
  const halfStick = mul(0.5, stickWidth);

  const end = (name: string): Node<IAutoMovieModelElement> => ({
    id: name,
    shape: {
      type: "extrusion",
      outer: rectangle(trayHalf, wall, trayTop),
      depth: wall,
    },
    color: BOARD,
  });
  const seat = (
    name: string,
    z: Value,
  ): Node<IAutoMovieModelConnection> => ({
    parent: { part: null, offset: { z } },
    child: { part: name, align: { z: "center" } },
  });

  return {
    type: "model",
    location,
    id: id ?? "matchbox",
    name: "matchbox",
    draw: {
      family: "tabletopSocialProps",
      units: TABLETOP_SOCIAL_PROPS_UNITS,
      seed,
      fixed,
      bands: TABLETOP_SOCIAL_PROPS_BANDS.matchbox,
      choices: {
        kind: { value: "matchbox", options: TABLETOP_SOCIAL_PROPS_OPTIONS },
      },
      constraints: [
        {
          terms: { length: 1, wall: -4, stickLength: -1 },
          minimum: 0,
          reason: "The match lies inside the drawer's ends.",
        },
        {
          terms: { height: 1, wall: -3, headDiameter: -1 },
          minimum: 0,
          reason: "The match head fits under the sleeve.",
        },
        {
          terms: { width: 1, wall: -4, headDiameter: -1 },
          minimum: 0,
          reason: "The match head fits between the drawer's walls.",
        },
        {
          terms: { stickLength: 1, headLength: -1 },
          minimum: 0,
          reason: "The head is part of the match.",
        },
        {
          terms: { length: 1, trayTravel: -1 },
          minimum: 0,
          reason: "The drawer stays in the sleeve when drawn.",
        },
      ],
    },
    parts: [
      {
        id: "sleeve",
        shape: {
          type: "extrusion",
          outer: rectangle(halfWidth, 0, height),
          holes: [rectangle(sleeveHole, wall, trayTop)],
          depth: length,
        },
        color: CARD,
      },
      {
        id: "tray",
        shape: {
          type: "extrusion",
          outer: [
            { x: mul(-1, trayHalf), y: wall },
            { x: trayHalf, y: wall },
            { x: trayHalf, y: trayTop },
            { x: trayInner, y: trayTop },
            { x: trayInner, y: trayFloor },
            { x: mul(-1, trayInner), y: trayFloor },
            { x: mul(-1, trayInner), y: trayTop },
            { x: mul(-1, trayHalf), y: trayTop },
          ],
          depth: sub(length, mul(2, wall)),
        },
        color: BOARD,
      },
      end("trayFront"),
      end("trayBack"),
      {
        id: "matchStick",
        shape: {
          type: "extrusion",
          outer: rectangle(
            halfStick,
            sub(matchHeight, halfStick),
            add(matchHeight, halfStick),
          ),
          depth: sub(stickLength, headLength),
        },
        color: "#d8b37a",
      },
      {
        id: "matchHead",
        shape: {
          type: "ellipsoid",
          radii: { x: headRadius, y: headRadius, z: mul(0.5, headLength) },
          latitudes: 6,
          longitudes: 10,
        },
        color: "#7d1f1a",
      },
      {
        id: "strikeStrip",
        shape: {
          type: "extrusion",
          outer: [
            { x: halfWidth, y: wall },
            { x: add(halfWidth, mul(0.2, wall)), y: wall },
            { x: add(halfWidth, mul(0.2, wall)), y: trayTop },
            { x: halfWidth, y: trayTop },
          ],
          depth: mul(0.85, length),
        },
        color: "#4b3626",
      },
    ],
    connections: [
      seat("trayFront", endShift),
      seat("trayBack", mul(-1, endShift)),
      seat("matchStick", mul(-0.5, headLength)),
      {
        parent: {
          part: null,
          offset: {
            y: matchHeight,
            z: mul(0.5, sub(stickLength, headLength)),
          },
        },
        child: { part: "matchHead" },
      },
    ],
    joints: [
      {
        id: "drawer",
        kind: "slider",
        at: {
          part: null,
          offset: { y: trayFloor },
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        travel: trayTravel,
        carries: ["tray", "trayFront", "trayBack", "matchStick", "matchHead"],
      },
    ],
    sites: [
      {
        id: "sleeve",
        kind: "handle",
        symmetry: "half",
        at: {
          part: "sleeve",
          align: { y: "center", z: "center" },
          axes: "model",
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        grip: "precision",
        aperture: width,
        length,
      },
      {
        id: "tray",
        kind: "handle",
        symmetry: "half",
        at: {
          part: "trayFront",
          align: { y: "center", z: "max" },
          axes: "model",
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 1, y: 0, z: 0 } },
        },
        grip: "precision",
        aperture: sub(height, mul(2, wall)),
        length: sub(width, mul(2, wall)),
      },
      {
        id: "strikeStrip",
        kind: "surface",
        direction: "normal",
        symmetry: "none",
        at: {
          part: "strikeStrip",
          align: { x: "max", y: "center", z: "center" },
          axes: "model",
          facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        width: mul(0.85, length),
        depth: sub(height, mul(2, wall)),
      },
      {
        id: "grip",
        kind: "handle",
        symmetry: "round",
        at: {
          part: "matchStick",
          align: { y: "center", z: "center" },
          axes: "model",
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        grip: "precision",
        aperture: stickWidth,
        length: sub(stickLength, headLength),
      },
      {
        id: "head",
        kind: "surface",
        direction: "along",
        symmetry: "round",
        at: {
          part: "matchHead",
          align: { z: "max" },
          axes: "model",
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 1, y: 0, z: 0 } },
        },
      },
    ],
    stands: true,
    physics: { mass, material: "paper" },
  };
}
