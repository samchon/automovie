import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeTissueBox } from "../../models/props/household/AutoMovieArchetypeTissueBox";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { TISSUE_BOX_UNITS } from "./TISSUE_BOX_UNITS";

type Dimension = AutoMovieArchetypeTissueBox.Dimension;
type Affordance = AutoMovieArchetypeTissueBox.Affordance;
type Bind = IAutoMovieModelDeclaration.IBind<number, Dimension>;
type Part = IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, Dimension>;

const CARTON: string = "#7fa7c9";
const TISSUE: string = "#f6f4f0";

/** How much of the carton's inside the stack of tissues fills. Authored. */
const FILL: number = 0.7;

/** Half the pulled tissue's width at the slot, by the slot's length. */
const GATHER: number = 0.3;

/** How far its tip sways off the slot's middle, by the slot's width. */
const TIP_SWAY: number = 0.1;

/**
 * A dispenser carton with an oval slot, a stack of tissues inside and the top
 * one standing gathered in the slot.
 */
export function createTissueBoxArchetype(
  params: AutoMovieArchetypeTissueBox.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<Affordance, Dimension> {
  const { kind, location, id, ...fixed } = params;
  const length = quantity<Dimension>(kind === "cube" ? "side" : "length");
  const width = quantity<Dimension>(kind === "cube" ? "side" : "width");
  const height = quantity<Dimension>("height");
  const wall = quantity<Dimension>("wallThickness");
  const slotLength = quantity<Dimension>("slotLength");
  const slotWidth = quantity<Dimension>("slotWidth");
  const tipHeight = quantity<Dimension>("tipHeight");
  const tipThickness = quantity<Dimension>("tipThickness");
  const halfLength = scaled(0.5, length);
  const halfWidth = scaled(0.5, width);
  const inner = difference<Dimension>(height, scaled(2, wall));
  const fill = scaled(FILL, inner);
  const stackTop = sum<Dimension>(wall, fill);
  const tip = sum<Dimension>(height, tipHeight);
  /** The thin sheet's section at a height: half its width and its sway. */
  const sheet = (y: Bind, share: number, sway: number) => {
    const back = difference<Dimension>(
      scaled(sway, slotWidth),
      scaled(0.5, tipThickness),
    );
    const front = sum<Dimension>(back, tipThickness);
    return [
      { x: scaled(-share, slotLength), y, z: back },
      { x: scaled(share, slotLength), y, z: back },
      { x: scaled(share, slotLength), y, z: front },
      { x: scaled(-share, slotLength), y, z: front },
    ];
  };
  const panel = (id: string, size: Record<"x" | "y" | "z", Bind>): Part => ({
    id,
    shape: { type: "box", width: size.x, height: size.y, depth: size.z },
    color: CARTON,
    surface: "paper",
  });
  const side = (
    id: "gripLeft" | "gripRight",
    sign: 1 | -1,
  ): IAutoMovieModelDeclaration.INode<
    IAutoMovieModelSite<Affordance>,
    Dimension
  > => ({
    id,
    kind: "handle",
    symmetry: "none",
    at: {
      part: null,
      offset: { x: scaled(sign, halfLength), y: scaled(0.5, height) },
      facing: { out: { x: sign, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
    },
    grip: "two-hand",
    length: width,
  });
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
  const limits = authoredLimits(TISSUE_BOX_UNITS, reasons);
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
            rectangular: kind === "rectangular" ? { limits } : {},
            cube: kind === "cube" ? { limits } : {},
          },
        },
      },
      constraints: [
        {
          terms:
            kind === "cube"
              ? { side: 1, slotLength: -1, wallThickness: -4 }
              : { length: 1, slotLength: -1, wallThickness: -4 },
          minimum: 0,
          reason: "The slot lies inside the top.",
        },
        {
          terms:
            kind === "cube"
              ? { side: 1, slotWidth: -1, wallThickness: -4 }
              : { width: 1, slotWidth: -1, wallThickness: -4 },
          minimum: 0,
          reason: "The slot lies inside the top.",
        },
        {
          terms: { slotWidth: 0.4, tipThickness: -1 },
          minimum: 0,
          reason: "The gathered tissue passes through the slot without its edges.",
        },
        {
          terms: { height: 1, wallThickness: -4 },
          minimum: 0,
          reason: "The boards leave room for the tissues.",
        },
      ],
    },
    parts: [
      panel("floor", { x: length, y: wall, z: width }),
      panel("front", { x: length, y: inner, z: wall }),
      panel("back", { x: length, y: inner, z: wall }),
      panel("sideLeft", {
        x: wall,
        y: inner,
        z: difference(width, scaled(2, wall)),
      }),
      panel("sideRight", {
        x: wall,
        y: inner,
        z: difference(width, scaled(2, wall)),
      }),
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
                radii: { x: scaled(0.5, slotLength), y: scaled(0.5, slotWidth) },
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
        id: "tissueStack",
        shape: {
          type: "box",
          width: difference(length, scaled(4, wall)),
          height: fill,
          depth: difference(width, scaled(4, wall)),
        },
        color: TISSUE,
        surface: "paper",
      },
      {
        id: "tissueTip",
        shape: {
          type: "loft",
          outer: [
            sheet(stackTop, 0.45, 0),
            sheet(difference(height, wall), GATHER, 0),
            sheet(height, GATHER, 0),
            sheet(sum(height, scaled(0.5, tipHeight)), 0.38, 0.25),
            sheet(tip, 0.2, TIP_SWAY),
          ],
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
      {
        parent: { part: "floor", align: { y: "max" } },
        child: { part: "tissueStack", align: { y: "min" } },
      },
    ],
    joints: [
      {
        id: "tissuePull",
        kind: "slider",
        at: {
          part: null,
          offset: { y: height },
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 0, y: 1, z: 0 } },
        },
        travel: difference(height, stackTop),
        carries: ["tissueTip"],
        rides: null,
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
      side("gripLeft", 1),
      side("gripRight", -1),
      {
        id: "slot",
        kind: "aperture",
        at: {
          part: null,
          offset: { y: height, z: scaled(0.5, slotWidth) },
          facing: { out: { x: 0, y: 0, z: -1 }, along: { x: -1, y: 0, z: 0 } },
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
          offset: { y: tip, z: scaled(TIP_SWAY, slotWidth) },
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
        grip: "precision",
        aperture: tipThickness,
        rides: "tissuePull",
      },
    ],
    physics: {
      mass: quantity<Dimension>("mass"),
      material: "paper",
      rests: "paper",
    },
  };
}
