import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeHandkerchief } from "../../models/props/household/AutoMovieArchetypeHandkerchief";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";
import { sheetOf } from "../yielding-parts/sheetOf";
import { HANDKERCHIEF_UNITS } from "./HANDKERCHIEF_UNITS";

type Dimension = AutoMovieArchetypeHandkerchief.Dimension;
type Affordance = AutoMovieArchetypeHandkerchief.Affordance;
type Node<Value> = IAutoMovieModelDeclaration.INode<Value, Dimension>;

const LINEN: string = "#f2eee4";

/** The layers of a cloth folded in half three times. */
const LAYERS = [0, 1, 2, 3, 4, 5, 6, 7] as const;

/**
 * The rounded folds, by their radius and height in thicknesses: the first fold
 * joins neighbouring layers at `-Z`, the second four layers at `+X` and the
 * last all eight at `-X`.
 */
const FOLDS = [
  { id: "foldA", edge: "back", radius: 1, height: 1 },
  { id: "foldB", edge: "back", radius: 1, height: 3 },
  { id: "foldC", edge: "back", radius: 1, height: 5 },
  { id: "foldD", edge: "back", radius: 1, height: 7 },
  { id: "foldE", edge: "left", radius: 2, height: 2 },
  { id: "foldF", edge: "left", radius: 2, height: 6 },
  { id: "foldG", edge: "right", radius: 4, height: 4 },
] as const;

/**
 * A square handkerchief, folded in eighths or opened flat.
 *
 * The two states are two forms: eight stacked layers, or one flat sheet. A
 * staging that opens the handkerchief changes one for the other.
 */
export function createHandkerchiefArchetype(
  params: AutoMovieArchetypeHandkerchief.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<Affordance, Dimension> {
  const { location, id, state, sideLength, sheet, ...fixed } = params;
  const width = quantity<Dimension>("width");
  const length = quantity<Dimension>("length");
  const thickness = quantity<Dimension>("thickness");
  const arealMass = quantity<Dimension>("arealMass");
  const folded = state === "folded";
  const across = folded ? scaled(0.25, width) : width;
  const deep = folded ? scaled(0.5, length) : length;
  const stack = folded ? scaled(LAYERS.length, thickness) : thickness;
  const middle = scaled(0.5, stack);
  const cloth = folded ? declareFolds() : declarePanel(sheet);
  const sites: Node<IAutoMovieModelSite<Affordance>>[] = [
    {
      id: "centerDab",
      kind: "surface",
      direction: "normal",
      at: { part: null, offset: { y: stack } },
      width: scaled(0.5, across),
      depth: scaled(0.5, deep),
    },
    folded
      ? {
          id: "grip",
          kind: "handle",
          symmetry: "half",
          at: {
            part: null,
            offset: { y: middle, z: scaled(0.5, deep) },
            facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 1, y: 0, z: 0 } },
          },
          grip: "precision",
          aperture: stack,
          length: scaled(0.5, across),
        }
      : {
          id: "grip",
          kind: "handle",
          symmetry: "half",
          at: {
            part: null,
            offset: { y: stack },
            facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
          },
          grip: "precision",
          // The cloth is gathered between the fingers, so it lies double.
          aperture: scaled(2, thickness),
        },
    {
      id: "cornerPinch",
      kind: "handle",
      symmetry: "none",
      at: {
        part: null,
        offset: { x: scaled(0.5, across), y: middle, z: scaled(0.5, deep) },
        facing: { out: { x: 1, y: 0, z: 1 }, along: { x: 1, y: 0, z: -1 } },
      },
      grip: "precision",
      aperture: stack,
    },
  ];
  if (folded)
    sites.push({
      id: "pocketFold",
      kind: "surface",
      direction: "normal",
      at: {
        part: null,
        offset: { y: middle, z: scaled(-0.5, deep) },
        facing: { out: { x: 0, y: 0, z: -1 }, along: { x: 1, y: 0, z: 0 } },
      },
      width: across,
      depth: stack,
    });
  return {
    type: "model",
    location,
    id: id ?? "handkerchief",
    name: "handkerchief",
    draw: {
      family: "handkerchief",
      units: HANDKERCHIEF_UNITS,
      seed,
      // The square's one side is both sizes the law that drapes a panel reads.
      fixed: { ...fixed, width: sideLength, length: sideLength },
      bands: {},
      limits: authoredLimits(HANDKERCHIEF_UNITS, {
        width: "The square has a positive side.",
        length: "The square has a positive side.",
        thickness: "The cloth has a positive thickness.",
        arealMass: "The cloth has a positive mass per area.",
      }),
      constraints: [
        // The packet is a quarter of the side wide and no thicker than half that.
        {
          terms: { width: 1, thickness: -8 * LAYERS.length },
          minimum: 0,
          reason: "The folds are thin beside the cloth.",
        },
      ],
    },
    parts: cloth.parts,
    connections: cloth.connections,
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

/**
 * The opened square as the one part called `panel`, whose frame the law that
 * drapes a textile reads. A measured cloth is limp and nothing holds it.
 */
function declarePanel(
  sheet: AutoMovieArchetypeHandkerchief.IParams["sheet"],
): ICloth {
  return {
    parts: [
      {
        id: "panel",
        shape: {
          type: "box",
          width: quantity<Dimension>("width"),
          height: quantity<Dimension>("thickness"),
          depth: quantity<Dimension>("length"),
        },
        color: LINEN,
        surface: "fabric",
        ...sheetOf(sheet, "z", ["grip"]),
      },
    ],
    connections: [
      { parent: { part: null }, child: { part: "panel", align: { y: "min" } } },
    ],
  };
}

/**
 * Eight stacked layers between their rounded folds, which together span a
 * quarter of the width and half of the length.
 */
function declareFolds(): ICloth {
  const thickness = quantity<Dimension>("thickness");
  const across = scaled(0.25, quantity<Dimension>("width"));
  const deep = scaled(0.5, quantity<Dimension>("length"));
  // The folds at -X and +X take four and two thicknesses, those at -Z one.
  const width = difference<Dimension>(across, scaled(6, thickness));
  const depth = difference<Dimension>(deep, thickness);
  const x = thickness;
  const z = scaled(0.5, thickness);
  return {
    parts: [
      ...LAYERS.map(
        (layer): Node<IAutoMovieModelElement> => ({
          id: `layer-${layer}`,
          shape: { type: "box", width, height: thickness, depth },
          color: LINEN,
          surface: "fabric",
        }),
      ),
      ...FOLDS.map((fold): Node<IAutoMovieModelElement> => {
        const radius = scaled(fold.radius, thickness);
        return {
          id: fold.id,
          shape: {
            type: "tube",
            segments: 8,
            // Half a round bar on the side of the edge it closes.
            arc:
              fold.edge === "right"
                ? { from: 90, to: 270 }
                : fold.edge === "left"
                  ? { from: -90, to: 90 }
                  : { from: 180, to: 360 },
            stations: [
              { y: 0, outer: radius },
              { y: fold.edge === "back" ? width : depth, outer: radius },
            ],
          },
          color: LINEN,
          surface: "fabric",
        };
      }),
    ],
    connections: [
      ...LAYERS.map(
        (layer): Node<IAutoMovieModelConnection> => ({
          parent: {
            part: null,
            offset: { x, y: scaled(layer, thickness), z },
          },
          child: { part: `layer-${layer}`, align: { y: "min" } },
        }),
      ),
      ...FOLDS.map((fold): Node<IAutoMovieModelConnection> => {
        const y = scaled(fold.height, thickness);
        return {
          parent:
            fold.edge === "back"
              ? {
                  part: null,
                  offset: { x, y, z: sum(scaled(-0.5, deep), thickness) },
                  turn: { z: 90 },
                }
              : {
                  part: null,
                  offset: {
                    x:
                      fold.edge === "right"
                        ? sum(
                            scaled(-0.5, across),
                            scaled(fold.radius, thickness),
                          )
                        : difference(
                            scaled(0.5, across),
                            scaled(fold.radius, thickness),
                          ),
                    y,
                    z,
                  },
                  turn: { x: 90 },
                },
          child: { part: fold.id, align: { y: "center" } },
        };
      }),
    ],
  };
}
