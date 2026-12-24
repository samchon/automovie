import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelJoint,
} from "@automovie/interface";

import type { AutoMovieArchetypeTabletopSocialProps } from "../../models/props/household/AutoMovieArchetypeTabletopSocialProps";
import { chamferedSection } from "../authored-measures/chamferedSection";
import { scaled } from "../authored-measures/scaled";
import { sidesAlike } from "../contact-surfaces/sidesAlike";
import { TABLETOP_SOCIAL_PROPS_OPTIONS } from "./TABLETOP_SOCIAL_PROPS_OPTIONS";
import { TABLETOP_SOCIAL_PROPS_REFERENCE } from "./TABLETOP_SOCIAL_PROPS_REFERENCE";
import { TABLETOP_SOCIAL_PROPS_UNITS } from "./TABLETOP_SOCIAL_PROPS_UNITS";

type Affordance = AutoMovieArchetypeTabletopSocialProps.Affordance;
type Dimension = AutoMovieArchetypeTabletopSocialProps.Dimension;
type Value = IAutoMovieModelDeclaration.IBind<number, Dimension>;
type Corner = Readonly<{ x: Value; y: Value }>;
type Node<Element> = IAutoMovieModelDeclaration.INode<Element, Dimension>;
type Outline = readonly (readonly [across: number, up: number])[];

/** A digit's outlines in shares of the display's height, about its middle. */
const ZERO: Outline = [
  [-0.18, -0.33],
  [0.18, -0.33],
  [0.18, 0.33],
  [-0.18, 0.33],
];
const ZERO_HOLE: Outline = [
  [-0.1, -0.25],
  [0.1, -0.25],
  [0.1, 0.25],
  [-0.1, 0.25],
];
const FIVE: Outline = [
  [-0.18, -0.33],
  [0.18, -0.33],
  [0.18, 0.04],
  [-0.1, 0.04],
  [-0.1, 0.25],
  [0.18, 0.25],
  [0.18, 0.33],
  [-0.18, 0.33],
  [-0.18, -0.04],
  [0.1, -0.04],
  [0.1, -0.25],
  [-0.18, -0.25],
];
const DOT: Outline = [
  [-0.04, -0.04],
  [0.04, -0.04],
  [0.04, 0.04],
  [-0.04, 0.04],
];

/** `5:00` as a player reads it, each sign beside the display's middle. */
const READING: readonly Readonly<{
  id: string;
  across: number;
  up: number;
  outline: Outline;
  hole?: Outline;
}>[] = [
  { id: "Minute", across: -0.55, up: 0, outline: FIVE },
  { id: "ColonHigh", across: -0.23, up: 0.13, outline: DOT },
  { id: "ColonLow", across: -0.23, up: -0.13, outline: DOT },
  { id: "TenSecond", across: 0.09, up: 0, outline: ZERO, hole: ZERO_HOLE },
  { id: "Second", across: 0.55, up: 0, outline: ZERO, hole: ZERO_HOLE },
];

/**
 * An electronic chess clock: a display for each player on its `+Z` face and a
 * sprung button above each display, both buttons up at rest.
 */
export function createChessClock(
  params: AutoMovieArchetypeTabletopSocialProps.IChessClockParams,
  seed?: number,
): IAutoMovieModelDeclaration<Affordance, Dimension> {
  const { kind: _kind, location, id, ...fixed } = params;
  const { caseCorner, displayRise } =
    TABLETOP_SOCIAL_PROPS_REFERENCE.chessClock;
  const width = { dimension: "width" } as const;
  const height = { dimension: "height" } as const;
  const depth = { dimension: "depth" } as const;
  const displayWidth = { dimension: "displayWidth" } as const;
  const displayHeight = { dimension: "displayHeight" } as const;
  const button = { dimension: "buttonDiameter" } as const;
  const rise = { dimension: "buttonRise" } as const;
  const travel = { dimension: "buttonTravel" } as const;
  const mass = { dimension: "mass" } as const;
  const halfHeight = scaled(0.5, height);
  const players = [
    { side: "Left", button: "leftButton", x: scaled(0.25, width) },
    { side: "Right", button: "rightButton", x: scaled(-0.25, width) },
  ] as const;

  const place = (outline: Outline): readonly Corner[] =>
    outline.map(([across, up]) => ({
      x: scaled(across, displayHeight),
      y: scaled(up, displayHeight),
    }));
  const face = (z: Value) =>
    chamferedSection<Dimension>(
      "xy",
      z,
      scaled(0.5, width),
      halfHeight,
      { dimension: "caseCorner" },
      { x: 0, other: halfHeight },
    );

  return {
    type: "model",
    location,
    id: id ?? "chessClock",
    name: "chess clock",
    draw: {
      family: "tabletopSocialProps",
      units: TABLETOP_SOCIAL_PROPS_UNITS,
      seed,
      fixed: { caseCorner, displayRise, ...fixed },
      choices: {
        kind: { value: "chessClock", options: TABLETOP_SOCIAL_PROPS_OPTIONS },
      },
      constraints: [
        {
          terms: { height: 1, caseCorner: -2, displayHeight: -1 },
          minimum: 0,
          reason: "The displays fit on the front.",
        },
        {
          terms: { width: 0.5, caseCorner: -2, displayWidth: -1 },
          minimum: 0,
          reason: "The two displays stand apart on the front.",
        },
        {
          terms: { displayWidth: 1, displayHeight: -1.5 },
          minimum: 0,
          reason: "The reading fits across its display.",
        },
        {
          terms: { width: 0.5, caseCorner: -2, buttonDiameter: -1 },
          minimum: 0,
          reason: "The two buttons stand apart on the top.",
        },
        {
          terms: { depth: 1, buttonDiameter: -1 },
          minimum: 0,
          reason: "The buttons fit across the top.",
        },
        {
          terms: { buttonRise: 1, buttonTravel: -1 },
          minimum: 0,
          reason: "A pressed button does not sink below the case top.",
        },
      ],
    },
    parts: [
      {
        id: "body",
        shape: {
          type: "loft",
          outer: [face(scaled(-0.5, depth)), face(scaled(0.5, depth))],
        },
        color: "#2b2f36",
      },
      ...players.flatMap(
        ({ side }): readonly Node<IAutoMovieModelElement>[] => [
          {
            id: `display${side}`,
            shape: {
              type: "box",
              width: displayWidth,
              height: displayHeight,
              depth: { dimension: "displayRise" },
            },
            color: "#b9c4a8",
          },
          ...READING.map(
            (sign): Node<IAutoMovieModelElement> => ({
              id: `display${side}${sign.id}`,
              shape: {
                type: "sheet",
                outline: place(sign.outline),
                ...(sign.hole === undefined
                  ? {}
                  : { holes: [place(sign.hole)] }),
              },
              color: "#1d211a",
            }),
          ),
          {
            id: `button${side}`,
            shape: {
              type: "cylinder",
              radius: scaled(0.5, button),
              height: rise,
            },
            color: "#d8dade",
          },
        ],
      ),
    ],
    connections: players.flatMap(
      ({ side, x }): readonly Node<IAutoMovieModelConnection>[] => [
        {
          parent: {
            part: "body",
            align: { y: "center", z: "max" },
            offset: { x },
          },
          child: { part: `display${side}`, align: { z: "min" } },
        },
        ...READING.map(
          (sign): Node<IAutoMovieModelConnection> => ({
            parent: {
              part: `display${side}`,
              align: { z: "max" },
              offset: {
                x: scaled(sign.across, displayHeight),
                y: scaled(sign.up, displayHeight),
              },
            },
            child: { part: `display${side}${sign.id}` },
          }),
        ),
        {
          parent: {
            part: "body",
            align: { y: "max", z: "center" },
            offset: { x },
          },
          child: { part: `button${side}`, align: { y: "min" } },
        },
      ],
    ),
    joints: players.map(
      (player): Node<IAutoMovieModelJoint<Affordance>> => ({
        id: player.button,
        kind: "button",
        at: { part: `button${player.side}`, align: { y: "max" } },
        travel,
        carries: [`button${player.side}`],
        rides: null,
      }),
    ),
    stands: true,
    rig: {
      symmetries: sidesAlike([
        ["leftButton", "rightButton"],
      ]),
    },
    physics: { mass, material: "plastic" },
  };
}
