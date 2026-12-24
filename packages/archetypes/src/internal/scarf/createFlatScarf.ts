import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeScarf } from "../../models/props/equipment/AutoMovieArchetypeScarf";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sidesAlike } from "../contact-surfaces/sidesAlike";
import { touching } from "../contact-surfaces/touching";
import { SCARF_LOOK } from "./SCARF_LOOK";
import { SCARF_UNITS } from "./SCARF_UNITS";
import { sheetOf } from "../yielding-parts/sheetOf";

type Dimension = AutoMovieArchetypeScarf.Dimension;
type Affordance = AutoMovieArchetypeScarf.Affordance;
type Node<Value> = IAutoMovieModelDeclaration.INode<Value, Dimension>;

/**
 * The places hands take, on an edge of the strip: each one's shares of the
 * width and the length from the middle, and the way out of the cloth there.
 */
const PINCHES = [
  { id: "neckFront", x: 0.5, z: 0.25, out: { x: 1, y: 0, z: 0 } },
  { id: "knot", x: 0.5, z: -0.25, out: { x: 1, y: 0, z: 0 } },
  { id: "leftTail", x: 0, z: 0.5, out: { x: 0, y: 0, z: 1 } },
  { id: "rightTail", x: 0, z: -0.5, out: { x: 0, y: 0, z: -1 } },
] as const;

/**
 * A woven strip lying flat, its width along X and its length along Z. A measured
 * cloth is limp and free, so hands lay it round a neck by its ends.
 */
export function createFlatScarf(
  params: AutoMovieArchetypeScarf.IFlatParams,
  seed?: number,
): IAutoMovieModelDeclaration<Affordance, Dimension> {
  const { drape: _drape, location, id, sheet, color = SCARF_LOOK.color, ...fixed } = params;
  const length = quantity("length");
  const width = quantity("width");
  const thickness = quantity("thickness");
  return {
    type: "model",
    location,
    id: id ?? "scarf",
    name: "scarf",
    draw: {
      family: "scarf",
      units: SCARF_UNITS,
      seed,
      fixed,
      limits: authoredLimits(SCARF_UNITS, {
        length: "A scarf has a length.",
        width: "A scarf has a width.",
        thickness: "The weave has a thickness.",
        arealMass: "The cloth has a weight.",
      }),
      constraints: [
        {
          terms: { length: 1, width: -1 },
          minimum: 0,
          reason: "A scarf is a long strip.",
        },
        {
          terms: { width: 1, thickness: -1 },
          minimum: 0,
          reason: "The strip is wider than it is thick.",
        },
      ],
    },
    parts: [
      {
        // One solid, since the law that drapes a textile reads the frame of the
        // single part called panel.
        id: "panel",
        shape: { type: "box", width, height: thickness, depth: length },
        ...SCARF_LOOK,
        color,
        ...sheetOf(sheet, "z", ["wear"]),
      },
    ],
    connections: [
      { parent: { part: null }, child: { part: "panel", align: { y: "min" } } },
    ],
    sites: touching([
      {
        id: "wear",
        at: {
          part: "panel",
          align: { x: "center", y: "min", z: "center" },
          axes: "model",
          facing: { out: { x: 0, y: -1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
      },
      ...PINCHES.map(
        ({ id, x, z, out }): Node<IAutoMovieModelSite<Affordance>> => ({
          id,
          symmetry: "none",
          at: {
            part: "panel",
            axes: "model",
            offset: { x: scaled(x, width), z: scaled(z, length) },
            facing: { out, along: { x: out.z, y: 0, z: out.x } },
          },
          aperture: thickness,
        }),
      ),
    ]),
    rig: {
      symmetries: sidesAlike([
        ["leftTail", "rightTail"],
      ], "z"),
    },
    physics: {
      massPer: {
        squareMetre: quantity("arealMass"),
        part: "panel",
        across: "y",
      },
      material: "fabric",
      acoustic: "soft",
    },
  };
}
