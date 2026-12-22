import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeWoodStock } from "../../models/props/tool/AutoMovieArchetypeWoodStock";
import { scaled } from "../authored-measures/scaled";
import { WOOD_STOCK_OPTIONS } from "./WOOD_STOCK_OPTIONS";
import { WOOD_STOCK_UNITS } from "./WOOD_STOCK_UNITS";

type Affordance = AutoMovieArchetypeWoodStock.Affordance;
type Dimension = AutoMovieArchetypeWoodStock.Dimension;

/** Authored run of the board's edge that a carrying hand takes, metres. */
const HAND: number = 0.1;

/** A plank lying flat along X, measured from its `+X` end. */
export function createBoard(
  params: AutoMovieArchetypeWoodStock.IBoardParams,
  seed?: number,
): IAutoMovieModelDeclaration<Affordance, Dimension> {
  const { kind: _kind, location, id, ...fixed } = params;
  const width = { dimension: "width" } as const;
  const thickness = { dimension: "thickness" } as const;
  const across = { x: 0, y: 0, z: 1 };
  const end = (
    name: "measureEnd" | "farEnd",
    side: 1 | -1,
  ): IAutoMovieModelDeclaration.INode<
    IAutoMovieModelSite<Affordance>,
    Dimension
  > => ({
    id: name,
    kind: "surface",
    direction: "normal",
    at: {
      part: "board",
      align: { x: side === 1 ? "max" : "min" },
      facing: { out: { x: side, y: 0, z: 0 }, along: across },
    },
    width,
    depth: thickness,
  });
  const inward = (name: "cutLine" | "hold", from: "cut" | "hold") =>
    ({
      id: name,
      kind: "surface",
      direction: "normal",
      at: {
        part: "board",
        align: { x: "max", y: "max" },
        offset: { x: scaled<Dimension>(-1, { dimension: from }) },
        facing: { out: { x: 0, y: 1, z: 0 }, along: across },
      },
      width,
    }) as const;
  return {
    type: "model",
    location,
    id: id ?? "board",
    name: "board",
    draw: {
      family: "woodStock",
      units: WOOD_STOCK_UNITS,
      seed,
      fixed,
      choices: { kind: { value: "board", options: WOOD_STOCK_OPTIONS } },
      constraints: [
        {
          terms: { length: 1, cut: -1 },
          minimum: 0,
          reason: "The line lies on the board.",
        },
        {
          terms: { length: 1, hold: -1 },
          minimum: 0,
          reason: "The hand holds the board itself.",
        },
      ],
    },
    parts: [
      {
        id: "board",
        shape: {
          type: "box",
          width: { dimension: "length" },
          height: thickness,
          depth: width,
        },
        color: "#c89f6a",
      },
    ],
    connections: [
      {
        parent: { part: null },
        child: { part: "board", align: { y: "min" } },
      },
    ],
    sites: [
      {
        id: "top",
        kind: "stack-top",
        at: { part: "board", align: { y: "max" } },
      },
      end("measureEnd", 1),
      end("farEnd", -1),
      inward("cutLine", "cut"),
      inward("hold", "hold"),
      {
        id: "edge",
        kind: "handle",
        symmetry: "none",
        at: {
          part: "board",
          align: { z: "max" },
          facing: { out: across, along: { x: 1, y: 0, z: 0 } },
        },
        grip: "precision",
        aperture: thickness,
        length: HAND,
      },
    ],
    stands: true,
    physics: { mass: { dimension: "mass" }, material: "wood" },
  };
}
