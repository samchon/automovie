import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelJoint,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeHandkerchief } from "../../models/props/household/AutoMovieArchetypeHandkerchief";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { quotient } from "../authored-measures/quotient";
import { sum } from "../authored-measures/sum";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { touching } from "../contact-surfaces/touching";
import type { ITextilePanel } from "../yielding-parts/ITextilePanel";
import { sheetOf } from "../yielding-parts/sheetOf";
import { HANDKERCHIEF_COLOR } from "./HANDKERCHIEF_COLOR";
import { HANDKERCHIEF_UNITS } from "./HANDKERCHIEF_UNITS";

type Dimension = AutoMovieArchetypeHandkerchief.Dimension;
type Affordance = AutoMovieArchetypeHandkerchief.Affordance;
type Node<Value> = IAutoMovieModelDeclaration.INode<Value, Dimension>;

/** The layers of a cloth folded in half three times. */
const LAYERS = [0, 1, 2, 3, 4, 5, 6, 7] as const;

/**
 * The folds of the packet and what turns on each, its layers counted from below. The
 * cloth was folded back to front, then in half across, then in half across again, so it
 * opens the other way round: the `quarter` folds first, then the `half` one and the
 * `length` ones last. A fold lies at an edge of the packet, between the layers that it
 * joins, and `turns` lifts its layers over that edge: about `+Z` or `-Z` at a side and
 * about `+X` or `-X` at the back.
 */
const FOLDS = [
  {
    id: "quarterFold",
    step: 0,
    edge: "right",
    at: 4,
    turns: 1,
    layers: [7],
    rides: null,
  },
  {
    id: "quarterFoldOver",
    step: 0,
    edge: "right",
    at: 4,
    turns: 1,
    layers: [4],
    rides: "halfFold",
  },
  {
    id: "halfFold",
    step: 1,
    edge: "left",
    at: 2,
    turns: -1,
    layers: [3],
    rides: null,
  },
  {
    id: "lengthFold1",
    step: 2,
    edge: "back",
    at: 1,
    turns: -1,
    layers: [1],
    rides: null,
  },
  {
    id: "lengthFold2",
    step: 2,
    edge: "back",
    at: 3,
    turns: 1,
    layers: [2],
    rides: "halfFold",
  },
  {
    id: "lengthFold3",
    step: 2,
    edge: "back",
    at: 5,
    turns: -1,
    layers: [5],
    rides: "quarterFoldOver",
  },
  {
    id: "lengthFold4",
    step: 2,
    edge: "back",
    at: 7,
    turns: 1,
    layers: [6],
    rides: "quarterFold",
  },
] as const;

/**
 * A square handkerchief, folded in eighths.
 *
 * It is eight panels on the folds between them, which the channel `opened` unfolds one
 * after the other until the whole square lies flat. A measured cloth is one limp sheet
 * instead, which has no folds to turn and starts open.
 */
export function createHandkerchiefArchetype(
  params: AutoMovieArchetypeHandkerchief.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<Affordance, Dimension> {
  const { location, id, sideLength, sheet, color = HANDKERCHIEF_COLOR, ...fixed } = params;
  const width = quantity<Dimension>("width");
  const length = quantity<Dimension>("length");
  const thickness = quantity<Dimension>("thickness");
  const arealMass = quantity<Dimension>("arealMass");
  const folded = sheet === undefined;
  const across = folded ? scaled(0.25, width) : width;
  const deep = folded ? scaled(0.5, length) : length;
  const stack = folded ? scaled(LAYERS.length, thickness) : thickness;
  const middle = scaled(0.5, stack);
  const cloth = sheet === undefined
    ? declareFolds(color)
    : declarePanel(color, sheet);
  const sites: Node<IAutoMovieModelSite<Affordance>>[] = [
    {
      id: "centerDab",
      at: { part: null, offset: { y: stack } },
      width: across,
      depth: deep,
    },
    {
      id: "middlePinch",
      symmetry: "half",
      at: {
        part: null,
        // The panel that stays has the square's middle at its left back corner.
        offset: {
          y: thickness,
          ...(folded ? { x: scaled(0.5, across), z: scaled(-0.5, deep) } : {}),
        },
        facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
      },
      // The cloth is gathered between the fingers, so it lies double.
      aperture: scaled(2, thickness),
    },
    {
      id: "cornerPinch",
      symmetry: "none",
      at: {
        part: null,
        offset: { x: scaled(0.5, across), y: middle, z: scaled(0.5, deep) },
        facing: { out: { x: 1, y: 0, z: 1 }, along: { x: 1, y: 0, z: -1 } },
      },
      aperture: stack,
    },
  ];
  if (folded)
    sites.push(
      {
        id: "grip",
        symmetry: "half",
        at: {
          part: null,
          offset: { y: middle, z: scaled(0.5, deep) },
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 1, y: 0, z: 0 } },
        },
        aperture: stack,
        length: across,
      },
      {
        id: "pocketFold",
        at: {
          part: null,
          offset: { y: middle, z: scaled(-0.5, deep) },
          facing: { out: { x: 0, y: 0, z: -1 }, along: { x: 1, y: 0, z: 0 } },
        },
        width: across,
        depth: stack,
      },
    );
  return {
    type: "model",
    location,
    id: id ?? "handkerchief",
    name: "handkerchief",
    draw: {
      family: "handkerchief",
      units: HANDKERCHIEF_UNITS,
      seed,
      // The square's one side fixes both width and length of the flat panel.
      fixed: { ...fixed, width: sideLength, length: sideLength },
      bands: {},
      limits: authoredLimits(HANDKERCHIEF_UNITS, {
        width: "The square has a positive side.",
        length: "The square has a positive side.",
        thickness: "The cloth has a positive thickness.",
        arealMass: "The cloth has a positive mass per area.",
      }),
    },
    parts: cloth.parts,
    connections: cloth.connections,
    ...(folded ? declareUnfolding(across, deep) : {}),
    sites: touching(sites),
    physics: {
      ...(folded
        ? {
            // The layers and folds are one square, which weighs what it does flat.
            mass: {
              operator: "*",
              left: { operator: "*", left: arealMass, right: width },
              right: length,
            },
          }
        : { massPer: { squareMetre: arealMass, part: "panel", across: "y" } }),
      material: "fabric",
      rests: "fabric",
    },
  };
}

/** The cloth's parts and where they lie. */
interface ICloth {
  parts: Node<IAutoMovieModelElement>[];
  connections: Node<IAutoMovieModelConnection>[];
}

/** The whole square as one limp part, which is held where it is gathered. */
function declarePanel(
  color: string,
  sheet: ITextilePanel.Sheet,
): ICloth {
  const panel: ITextilePanel<Dimension>["part"] = {
    id: "panel",
    shape: {
      type: "box",
      width: quantity<Dimension>("width"),
      height: quantity<Dimension>("thickness"),
      depth: quantity<Dimension>("length"),
    },
    color,
    surface: "fabric",
    ...sheetOf(sheet, "z", ["middlePinch"]),
  };
  return {
    parts: [panel],
    connections: [
      { parent: { part: null }, child: { part: "panel", align: { y: "min" } } },
    ],
  };
}

/** Eight layers on each other, a quarter of the width wide and half of the length deep. */
function declareFolds(color: string): ICloth {
  const thickness = quantity<Dimension>("thickness");
  return {
    parts: LAYERS.map(
      (layer): Node<IAutoMovieModelElement> => ({
        id: `layer-${layer}`,
        shape: {
          type: "box",
          width: scaled(0.25, quantity<Dimension>("width")),
          height: thickness,
          depth: scaled(0.5, quantity<Dimension>("length")),
        },
        color,
        surface: "fabric",
      }),
    ),
    connections: LAYERS.map(
      (layer): Node<IAutoMovieModelConnection> => ({
        parent: { part: null, offset: { y: scaled(layer, thickness) } },
        child: { part: `layer-${layer}`, align: { y: "min" } },
      }),
    ),
  };
}

/** The folds as hinges, each open by half a turn, and the channel that opens them in turn. */
function declareUnfolding(
  across: Size,
  deep: Size,
): Pick<IAutoMovieModelDeclaration<Affordance, Dimension>, "joints" | "rig"> {
  const thickness = quantity<Dimension>("thickness");
  const steps = 3;
  return {
    joints: FOLDS.map(
      (
        { id, edge, at, turns, layers, rides },
      ): Node<IAutoMovieModelJoint<Affordance>> => ({
        id,
        kind: "hinge",
        at: {
          part: null,
          offset: {
            y: scaled(at, thickness),
            ...(edge === "back"
              ? { z: scaled(-0.5, deep) }
              : { x: scaled(edge === "left" ? 0.5 : -0.5, across) }),
          },
          facing:
            edge === "back"
              ? { out: { x: turns, y: 0, z: 0 }, along: { x: 0, y: 1, z: 0 } }
              : { out: { x: 0, y: 0, z: turns }, along: { x: 1, y: 0, z: 0 } },
        },
        travel: 180,
        carries: layers.map((layer) => `layer-${layer}`),
        rides,
      }),
    ),
    rig: {
      channels: [
        { id: "opened", unit: "share", range: { least: 0, most: 1 }, rest: 0 },
      ],
      couplings: FOLDS.map(({ id, step }) => ({
        type: "table",
        id: `${id}#opening`,
        leader: { of: "opened" },
        follower: { of: id },
        rows: [
          ...(step > 0 ? [{ leader: 0, follower: 0 }] : []),
          { leader: quotient<never>(step, steps), follower: 0 },
          { leader: quotient<never>(sum<never>(step, 1), steps), follower: 180 },
          ...(step < 2 ? [{ leader: 1, follower: 180 }] : []),
        ],
      })),
    },
  };
}

type Size = IAutoMovieModelDeclaration.IBind<number, Dimension>;
