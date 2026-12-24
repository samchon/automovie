import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeWoodStock } from "../../models/props/tool/AutoMovieArchetypeWoodStock";
import { scaled } from "../authored-measures/scaled";
import { touching } from "../contact-surfaces/touching";
import { WOOD_STOCK_UNITS } from "./WOOD_STOCK_UNITS";
import { woodStockOptions } from "./woodStockOptions";

/**
 * A plank lying flat along X, measured from its `+X` end. The line to cut and the
 * place to hold stand only where their author states how far in they lie.
 */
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
  const places = (
    [
      { name: "cutLine", from: "cut", reason: "The line lies on the board." },
      { name: "hold", from: "hold", reason: "The hand holds the board itself." },
    ] as const
  ).filter(({ from }) => fixed[from] !== undefined);
  const inward = ({ name, from }: (typeof places)[number]) =>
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
      choices: { kind: { value: "board", options: woodStockOptions(fixed) } },
      constraints: places.map(({ from, reason }) => ({
        terms: { length: 1, [from]: -1 },
        minimum: 0,
        reason,
      })),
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
    sites: touching([
      {
        id: "top",
        kind: "stack-top",
        at: { part: "board", align: { y: "max" } },
      },
      end("measureEnd", 1),
      end("farEnd", -1),
      ...places.map(inward),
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
        length: { dimension: "length" },
      },
    ]),
    stands: true,
    physics: { mass: { dimension: "mass" }, material: "wood" },
  };
}
type Affordance = AutoMovieArchetypeWoodStock.Affordance;

type Dimension = AutoMovieArchetypeWoodStock.Dimension;
