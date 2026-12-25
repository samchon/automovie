import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelJoint,
} from "@automovie/interface";

import type { AutoMovieArchetypeTabletopSocialProps } from "../../models/props/household/AutoMovieArchetypeTabletopSocialProps";
import { chamferedSection } from "../authored-measures/chamferedSection";
import { scaled } from "../authored-measures/scaled";
import { PRESSED } from "../contact-surfaces/PRESSED";
import { sidesAlike } from "../contact-surfaces/sidesAlike";
import { CLOCK_SIGN } from "./CLOCK_SIGN";
import { TABLETOP_SOCIAL_PROPS_COLORS } from "./TABLETOP_SOCIAL_PROPS_COLORS";
import { layClockReading } from "./layClockReading";
import { TABLETOP_SOCIAL_PROPS_OPTIONS } from "./TABLETOP_SOCIAL_PROPS_OPTIONS";
import { TABLETOP_SOCIAL_PROPS_REFERENCE } from "./TABLETOP_SOCIAL_PROPS_REFERENCE";
import { TABLETOP_SOCIAL_PROPS_UNITS } from "./TABLETOP_SOCIAL_PROPS_UNITS";

type Affordance = AutoMovieArchetypeTabletopSocialProps.Affordance;
type Dimension = AutoMovieArchetypeTabletopSocialProps.Dimension;
type Value = IAutoMovieModelDeclaration.IBind<number, Dimension>;
type Node<Element> = IAutoMovieModelDeclaration.INode<Element, Dimension>;

/** The corners of a bar, in halves of its size. */
const CORNERS = [
  { x: -0.5, y: -0.5 },
  { x: 0.5, y: -0.5 },
  { x: 0.5, y: 0.5 },
  { x: -0.5, y: 0.5 },
] as const;

/**
 * An electronic chess clock: a display for each player on its `+Z` face and a
 * sprung button above each display, both buttons up at rest.
 */
export function createChessClock(
  params: AutoMovieArchetypeTabletopSocialProps.IChessClockParams,
  seed?: number,
): IAutoMovieModelDeclaration<Affordance, Dimension> {
  const { kind: _kind, location, id, colors, reading, sign: signed, ...fixed } =
    params;
  const sign = { ...CLOCK_SIGN, ...signed };
  const { caseCorner, displayRise } =
    TABLETOP_SOCIAL_PROPS_REFERENCE.chessClock;
  const painted = { ...TABLETOP_SOCIAL_PROPS_COLORS, ...colors };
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
  // Each player's display and button in the middle of a half of the clock.
  const players = [
    {
      side: "Left",
      button: "leftButton",
      x: scaled(0.25, width),
      time: layClockReading(reading?.left ?? "5:00", sign),
    },
    {
      side: "Right",
      button: "rightButton",
      x: scaled(-0.25, width),
      time: layClockReading(reading?.right ?? "5:00", sign),
    },
  ] as const;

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
          terms: {
            displayWidth: 1,
            displayHeight: -Math.max(...players.map(({ time }) => time.width)),
          },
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
        color: painted.case,
      },
      ...players.flatMap(
        ({ side, time }): readonly Node<IAutoMovieModelElement>[] => [
          {
            id: `display${side}`,
            shape: {
              type: "box",
              width: displayWidth,
              height: displayHeight,
              depth: { dimension: "displayRise" },
            },
            color: painted.display,
          },
          ...time.strokes.map(
            (stroke, index): Node<IAutoMovieModelElement> => ({
              id: `display${side}Stroke${index}`,
              shape: {
                type: "sheet",
                outline: CORNERS.map(({ x, y }) => ({
                  x: scaled(x * stroke.width, displayHeight),
                  y: scaled(y * stroke.height, displayHeight),
                })),
              },
              color: painted.digits,
            }),
          ),
          {
            id: `button${side}`,
            shape: {
              type: "cylinder",
              radius: scaled(0.5, button),
              height: rise,
            },
            color: painted.button,
          },
        ],
      ),
    ],
    connections: players.flatMap(
      ({ side, x, time }): readonly Node<IAutoMovieModelConnection>[] => [
        {
          parent: {
            part: "body",
            align: { y: "center", z: "max" },
            offset: { x },
          },
          child: { part: `display${side}`, align: { z: "min" } },
        },
        ...time.strokes.map(
          (stroke, index): Node<IAutoMovieModelConnection> => ({
            parent: {
              part: `display${side}`,
              align: { z: "max" },
              offset: {
                x: scaled(stroke.x, displayHeight),
                y: scaled(stroke.y, displayHeight),
              },
            },
            child: { part: `display${side}Stroke${index}` },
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
        kind: "slider",
        axis: PRESSED,
        label: "button",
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
