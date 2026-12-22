import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeTissueBox } from "../../models/props/household/AutoMovieArchetypeTissueBox";
import { authoredLimits } from "../household-geometry/authoredLimits";
import { difference } from "../household-geometry/difference";
import { quantity } from "../household-geometry/quantity";
import { scaled } from "../household-geometry/scaled";
import { sum } from "../household-geometry/sum";
import { TISSUE_BOX_UNITS } from "./TISSUE_BOX_UNITS";

type Dimension = AutoMovieArchetypeTissueBox.Dimension;
type Affordance = AutoMovieArchetypeTissueBox.Affordance;

const CARTON: string = "#7fa7c9";
const TISSUE: string = "#f6f4f0";

/** A dispenser carton with an oval slot and a tissue standing out of it. */
export function createTissueBoxArchetype(
  params: AutoMovieArchetypeTissueBox.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<Affordance, Dimension> {
  const { kind, location, id, ...fixed } = params;
  const length =
    kind === "cube"
      ? quantity<Dimension>("side")
      : quantity<Dimension>("length");
  const width =
    kind === "cube"
      ? quantity<Dimension>("side")
      : quantity<Dimension>("width");
  const height = quantity<Dimension>("height");
  const wall = quantity<Dimension>("wallThickness");
  const slotLength = quantity<Dimension>("slotLength");
  const slotWidth = quantity<Dimension>("slotWidth");
  const tipHeight = quantity<Dimension>("tipHeight");
  const tipThickness = quantity<Dimension>("tipThickness");
  const halfLength = scaled(0.5, length);
  const halfWidth = scaled(0.5, width);
  const top = difference<Dimension>(height, wall);
  const inner = difference<Dimension>(height, scaled(2, wall));
  const tip = sum<Dimension>(height, tipHeight);
  const tipSection = (
    y: IAutoMovieModelDeclaration.IBind<number, Dimension>,
    share: number,
  ) => [
    { x: scaled(-share, slotLength), y, z: scaled(-0.5, tipThickness) },
    { x: scaled(share, slotLength), y, z: scaled(-0.5, tipThickness) },
    { x: scaled(share, slotLength), y, z: scaled(0.5, tipThickness) },
    { x: scaled(-share, slotLength), y, z: scaled(0.5, tipThickness) },
  ];
  const reasons: Partial<Record<Dimension, string>> = {
    height: "The carton rises from its base.",
    wallThickness: "The board has a positive thickness.",
    slotLength: "The slot has a positive length.",
    slotWidth: "The slot has a positive width.",
    tipHeight: "The tissue stands out of the slot.",
    tipThickness: "The tissue has a positive thickness.",
    mass: "The filled box has a positive mass.",
  };
  if (kind === "cube") reasons.side = "The cube carton has a positive side.";
  else {
    reasons.length = "The carton has a positive length.";
    reasons.width = "The carton has a positive width.";
  }
  return {
    type: "model",
    location,
    id: id ?? "tissueBox",
    name: "tissue box",
    draw: {
      family: "tissueBox",
      units: TISSUE_BOX_UNITS,
      seed,
      fixed,
      choices: {
        kind: {
          value: kind,
          options: {
            rectangular: {
              limits:
                kind === "rectangular"
                  ? authoredLimits(TISSUE_BOX_UNITS, reasons)
                  : {},
            },
            cube: {
              limits:
                kind === "cube"
                  ? authoredLimits(TISSUE_BOX_UNITS, reasons)
                  : {},
            },
          },
        },
      },
      constraints:
        kind === "cube"
          ? [
              {
                terms: { side: 1, slotLength: -1, wallThickness: -4 },
                minimum: 0,
                reason: "The slot lies inside the top.",
              },
              {
                terms: { side: 1, slotWidth: -1, wallThickness: -4 },
                minimum: 0,
                reason: "The slot lies inside the top.",
              },
            ]
          : [
              {
                terms: { length: 1, slotLength: -1, wallThickness: -4 },
                minimum: 0,
                reason: "The slot lies inside the top.",
              },
              {
                terms: { width: 1, slotWidth: -1, wallThickness: -4 },
                minimum: 0,
                reason: "The slot lies inside the top.",
              },
            ],
    },
    parts: [
      {
        id: "floor",
        shape: { type: "box", width: length, height: wall, depth: width },
        color: CARTON,
        surface: "paper",
      },
      {
        id: "front",
        shape: { type: "box", width: length, height: inner, depth: wall },
        color: CARTON,
        surface: "paper",
      },
      {
        id: "back",
        shape: { type: "box", width: length, height: inner, depth: wall },
        color: CARTON,
        surface: "paper",
      },
      {
        id: "sideLeft",
        shape: {
          type: "box",
          width: wall,
          height: inner,
          depth: difference(width, scaled(2, wall)),
        },
        color: CARTON,
        surface: "paper",
      },
      {
        id: "sideRight",
        shape: {
          type: "box",
          width: wall,
          height: inner,
          depth: difference(width, scaled(2, wall)),
        },
        color: CARTON,
        surface: "paper",
      },
      {
        id: "top",
        shape: {
          type: "extrusion",
          outer: [
            { x: scaled(-1, halfLength), y: scaled(-1, halfWidth) },
            { x: halfLength, y: scaled(-1, halfWidth) },
            { x: halfLength, y: halfWidth },
            { x: scaled(-1, halfLength), y: halfWidth },
          ],
          holes: [
            [
              {
                center: { x: 0, y: 0 },
                radii: {
                  x: scaled(0.5, slotLength),
                  y: scaled(0.5, slotWidth),
                },
                from: 0,
                to: 360,
                segments: 24,
              },
            ],
          ],
          depth: wall,
        },
        color: CARTON,
        surface: "paper",
      },
      {
        id: "tissueTip",
        shape: {
          type: "loft",
          outer: [tipSection(top, 0.3), tipSection(tip, 0.18)],
        },
        color: TISSUE,
        surface: "paper",
      },
    ],
    connections: [
      { parent: { part: null }, child: { part: "floor", align: { y: "min" } } },
      {
        parent: {
          part: null,
          offset: { y: wall, z: difference(halfWidth, scaled(0.5, wall)) },
        },
        child: { part: "front", align: { y: "min" } },
      },
      {
        parent: {
          part: null,
          offset: { y: wall, z: difference(scaled(0.5, wall), halfWidth) },
        },
        child: { part: "back", align: { y: "min" } },
      },
      {
        parent: {
          part: null,
          offset: { x: difference(halfLength, scaled(0.5, wall)), y: wall },
        },
        child: { part: "sideLeft", align: { y: "min" } },
      },
      {
        parent: {
          part: null,
          offset: { x: difference(scaled(0.5, wall), halfLength), y: wall },
        },
        child: { part: "sideRight", align: { y: "min" } },
      },
      {
        parent: {
          part: null,
          offset: { y: difference(height, scaled(0.5, wall)) },
          turn: { x: 90 },
        },
        child: { part: "top" },
      },
    ],
    sites: [
      {
        id: "base",
        kind: "surface",
        direction: "normal",
        at: {
          part: null,
          facing: { out: { x: 0, y: -1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
        width: length,
        depth: width,
      },
      {
        id: "grip",
        kind: "handle",
        symmetry: "none",
        at: {
          part: null,
          offset: { y: scaled(0.5, height) },
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
        grip: "two-hand",
        length,
      },
      {
        id: "slot",
        kind: "aperture",
        at: {
          part: null,
          offset: { y: height },
          facing: { out: { x: 0, y: -1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
        width: slotLength,
        height: slotWidth,
      },
      {
        id: "pullTip",
        kind: "handle",
        symmetry: "half",
        at: {
          part: null,
          offset: { y: tip },
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
        grip: "precision",
        aperture: tipThickness,
      },
    ],
    physics: {
      mass: quantity<Dimension>("mass"),
      material: "paper",
      rests: "paper",
    },
  };
}
