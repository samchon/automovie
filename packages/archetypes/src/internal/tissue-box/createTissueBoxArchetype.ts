import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeTissueBox } from "../../models/props/household/AutoMovieArchetypeTissueBox";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { difference } from "../authored-measures/difference";
import { openLaws } from "../authored-measures/openLaws";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { statedLimits } from "../authored-measures/statedLimits";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";
import { sheetOf } from "../yielding-parts/sheetOf";
import { TISSUE_BOX_UNITS } from "./TISSUE_BOX_UNITS";

type Dimension = AutoMovieArchetypeTissueBox.Dimension;
type Affordance = AutoMovieArchetypeTissueBox.Affordance;
type Bind = IAutoMovieModelDeclaration.IBind<number, Dimension>;
type Part = IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, Dimension>;

const CARTON: string = "#7fa7c9";
const TISSUE: string = "#f6f4f0";

/** The authored law of each lesser size whose author states none. */
const LAWS = {
  stackHeight: scaled(
    0.7,
    difference(
      quantity<Dimension>("height"),
      scaled(2, quantity<Dimension>("wallThickness")),
    ),
  ),
  stackGap: scaled(1, quantity<Dimension>("wallThickness")),
  gatherWidth: scaled(0.6, quantity<Dimension>("slotLength")),
  fanWidth: scaled(0.76, quantity<Dimension>("slotLength")),
  tipWidth: scaled(0.4, quantity<Dimension>("slotLength")),
  fanSway: scaled(0.25, quantity<Dimension>("slotWidth")),
  tipSway: scaled(0.1, quantity<Dimension>("slotWidth")),
} as const;

/**
 * A dispenser carton with an oval slot, a stack of tissues inside and the top
 * one standing gathered in the slot.
 *
 * A measured tissue is limp above the slot, which holds it gathered; else it is
 * one stiff sheet. The next one does not follow it.
 */
export function createTissueBoxArchetype(
  params: AutoMovieArchetypeTissueBox.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<Affordance, Dimension> {
  const { kind, location, id, sheet: cloth, ...fixed } = params;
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
  const fill = quantity<Dimension>("stackHeight");
  const stackTop = sum<Dimension>(wall, fill);
  const tip = sum<Dimension>(height, tipHeight);
  // The two boards and the gaps between which the stack lies.
  const room = scaled(2, sum<Dimension>(wall, quantity<Dimension>("stackGap")));
  const gathered = quantity<Dimension>("gatherWidth");
  const fanned = quantity<Dimension>("fanWidth");
  const tipSway = quantity<Dimension>("tipSway");
  /** The thin sheet's section at a height: its width and its sway. */
  const sheet = (y: Bind, across: Bind, sway: Bind) => {
    const back = difference<Dimension>(sway, scaled(0.5, tipThickness));
    const front = sum<Dimension>(back, tipThickness);
    return [
      { x: scaled(-0.5, across), y, z: back },
      { x: scaled(0.5, across), y, z: back },
      { x: scaled(0.5, across), y, z: front },
      { x: scaled(-0.5, across), y, z: front },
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
  const limits = {
    ...authoredLimits(TISSUE_BOX_UNITS, reasons),
    ...statedLimits<Dimension>(fixed, TISSUE_BOX_UNITS, {
      stackHeight: "The box holds some tissues.",
      stackGap: "The stack lies loose in the box.",
      gatherWidth: "The tissue is gathered in the slot.",
      fanWidth: "The tissue spreads on either side of the slot.",
      tipWidth: "The fingers take the tissue's tip.",
      fanSway: "The free tissue hangs over to the front.",
      tipSway: "The tissue's tip stands off the slot's middle.",
    }),
  };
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
      laws: openLaws<Dimension>(fixed, LAWS),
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
          terms: { height: 1, wallThickness: -2, stackHeight: -1 },
          minimum: 0,
          reason: "The boards leave room for the tissues.",
        },
      ],
    },
    // The sheet passes the slot standing and fully drawn.
    relations: [{ type: "apart", things: ["tissueTip"], from: ["top"] }],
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
          width: difference(length, room),
          height: fill,
          depth: difference(width, room),
        },
        color: TISSUE,
        surface: "paper",
      },
      {
        id: "tissueTip",
        shape: {
          type: "loft",
          outer: [
            sheet(stackTop, fanned, 0),
            sheet(difference(height, wall), gathered, 0),
            sheet(height, gathered, 0),
            ...(cloth === undefined
              ? [
                  sheet(
                    sum(height, scaled(0.5, tipHeight)),
                    fanned,
                    quantity<Dimension>("fanSway"),
                  ),
                  sheet(tip, quantity<Dimension>("tipWidth"), tipSway),
                ]
              : []),
          ],
        },
        color: TISSUE,
        surface: "paper",
      },
      ...(cloth === undefined
        ? []
        : [
            {
              // The free part, flat before it falls over the slot's edge.
              id: "tissueFan",
              shape: {
                type: "box" as const,
                width: fanned,
                height: tipHeight,
                depth: tipThickness,
              },
              color: TISSUE,
              surface: "paper" as const,
              ...sheetOf(cloth, "y", ["tissueRoot"]),
            },
          ]),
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
      ...(cloth === undefined
        ? []
        : [
            {
              parent: { part: null, offset: { y: height } },
              child: { part: "tissueFan", align: { y: "min" as const } },
            },
          ]),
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
        carries: ["tissueTip", ...(cloth === undefined ? [] : ["tissueFan"])],
        rides: null,
      },
    ],
    sites: touching([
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
          ...(cloth === undefined
            ? { part: null, offset: { y: tip, z: tipSway } }
            : { part: "tissueFan", align: { y: "max" as const } }),
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
        grip: "precision",
        aperture: tipThickness,
        rides: "tissuePull",
      },
      ...(cloth === undefined
        ? []
        : [
            {
              id: "tissueRoot" as const,
              kind: "surface" as const,
              at: {
                part: "tissueFan",
                align: { y: "min" as const },
                facing: { out: { x: 0, y: -1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
              },
              width: fanned,
              depth: tipThickness,
              rides: "tissuePull" as const,
            },
          ]),
    ]),
    physics: {
      mass: quantity<Dimension>("mass"),
      material: "paper",
      rests: "paper",
    },
  };
}
