import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeScarf } from "../../models/props/equipment/AutoMovieArchetypeScarf";
import type { WornAmount } from "../worn-shared/WornAmount";
import { wornAdd } from "../worn-shared/wornAdd";
import { wornLimit } from "../worn-shared/wornLimit";
import { wornScale } from "../worn-shared/wornScale";
import { wornSize } from "../worn-shared/wornSize";
import { wornSub } from "../worn-shared/wornSub";
import { SCARF_UNITS } from "./SCARF_UNITS";

type Dimension = AutoMovieArchetypeScarf.Dimension;
type Affordance = AutoMovieArchetypeScarf.Affordance;
type Node<Value> = IAutoMovieModelDeclaration.INode<Value, Dimension>;

/** Fringe tassels across each end. */
const TASSELS: readonly number[] = [-0.4, -0.2, 0, 0.2, 0.4];

/** A woven strip lying flat along X with a fringe at both ends. */
export function createScarfArchetype(
  params: AutoMovieArchetypeScarf.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<Affordance, Dimension> {
  const { location, id, ...fixed } = params;
  const length = wornSize("length");
  const width = wornSize("width");
  const thickness = wornSize("thickness");
  const east = wornScale(0.5, length);
  const fringe = wornScale(0.125, width);
  const half = wornScale(0.5, thickness);
  const tassels = ([1, -1] as const).flatMap((sign) =>
    TASSELS.map(
      (share, i): Node<IAutoMovieModelElement> => ({
        id: `fringe${sign > 0 ? "Left" : "Right"}${i}`,
        shape: {
          type: "strut",
          radius: half,
          from: {
            part: null,
            offset: {
              x: wornScale(sign, east),
              y: half,
              z: wornScale(share, width),
            },
          },
          to: {
            part: null,
            offset: {
              x: wornScale(sign, wornAdd(east, fringe)),
              y: half,
              z: wornScale(share, width),
            },
          },
        },
        color: "#a33a3a",
        surface: "fabric",
      }),
    ),
  );
  const site = (
    id: Affordance,
    x: WornAmount<Dimension>,
    out: { x: number; y: number; z: number },
  ): Node<IAutoMovieModelSite<Affordance>> => ({
    id,
    kind: "handle",
    symmetry: "half",
    at: {
      part: null,
      offset: { x, y: half },
      facing: { out, along: { x: 0, y: 0, z: 1 } },
    },
    grip: "precision",
    aperture: thickness,
    length: wornSub(width, thickness),
  });
  const quarter = wornScale(0.25, length);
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
      limits: {
        length: wornLimit("m", "A scarf has a length."),
        width: wornLimit("m", "A scarf has a width."),
        thickness: wornLimit("m", "The weave has a thickness."),
        arealMass: wornLimit("kg/m2", "A weighed fabric."),
      },
      constraints: [
        {
          terms: { length: 1, width: -2 },
          minimum: 0,
          reason: "A scarf is a long strip.",
        },
        {
          terms: { width: 1, thickness: -4 },
          minimum: 0,
          reason: "The strip is wider than it is thick.",
        },
      ],
    },
    parts: [
      {
        id: "strip",
        shape: {
          type: "box",
          width: length,
          height: thickness,
          depth: width,
        },
        color: "#a33a3a",
        surface: "fabric",
      },
      ...tassels,
    ],
    connections: [
      { parent: { part: null }, child: { part: "strip", align: { y: "min" } } },
    ],
    sites: [
      {
        id: "wear",
        kind: "socket",
        at: {
          part: null,
          offset: { y: thickness },
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
      },
      site("neckFront", quarter, { x: 0, y: 1, z: 0 }),
      site("leftTail", east, { x: 1, y: 0, z: 0 }),
      site("rightTail", wornScale(-1, east), { x: -1, y: 0, z: 0 }),
      site("knot", wornScale(-1, quarter), { x: 0, y: 1, z: 0 }),
    ],
    physics: {
      massPer: {
        squareMetre: wornSize("arealMass"),
        part: "strip",
        across: "y",
      },
      material: "fabric",
      acoustic: "soft",
    },
  };
}
