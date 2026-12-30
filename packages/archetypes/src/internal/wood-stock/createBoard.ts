import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeWoodStock } from "../../models/props/tool/AutoMovieArchetypeWoodStock";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { touching } from "../contact-surfaces/touching";
import { WOOD_STOCK_COLORS } from "./WOOD_STOCK_COLORS";
import { WOOD_STOCK_UNITS } from "./WOOD_STOCK_UNITS";
import { woodStockOptions } from "./woodStockOptions";

/**
 * A plank lying flat along X, measured from its `+X` end. The line to cut and the
 * place to hold stand only where their author states how far in they lie.
 *
 * With a line it is two pieces that a joint without travel holds together on it, so
 * that a cut there parts them.
 */
export function createBoard(
  params: AutoMovieArchetypeWoodStock.IBoardParams,
  seed?: number,
): IAutoMovieModelDeclaration<Affordance, Dimension> {
  const { kind: _kind, location, id, color = WOOD_STOCK_COLORS.board, ...fixed } = params;
  const { cut: line, hold } = fixed;
  const length = quantity<Dimension>("length");
  const width = quantity<Dimension>("width");
  const thickness = quantity<Dimension>("thickness");
  const cut = quantity<Dimension>("cut");
  const onOffcut = { operator: ">", left: cut, right: quantity<Dimension>("hold") } as const;
  const across = { x: 0, y: 0, z: 1 };
  const lined: boolean = line !== undefined;
  const kept = lined ? difference<Dimension>(length, cut) : length;
  const measured = lined ? "offcut" : "board";
  const piece = (
    name: "board" | "offcut",
    along: IAutoMovieModelDeclaration.IBind<number, Dimension>,
  ): IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, Dimension> => ({
    id: name,
    shape: { type: "box", width: along, height: thickness, depth: width },
    color,
  });
  const end = (
    name: "measureEnd" | "farEnd",
    part: "board" | "offcut",
    side: 1 | -1,
  ): Site => ({
    id: name,
    at: {
      part,
      align: { x: side === 1 ? "max" : "min" },
      facing: { out: { x: side, y: 0, z: 0 }, along: across },
    },
    width,
    depth: thickness,
  });
  /** A place on a piece's top, so far in from its `+X` end. */
  const inward = (
    name: "cutLine" | "grip",
    part: "board" | "offcut",
    from: IAutoMovieModelDeclaration.IBind<number, Dimension>,
  ): Site => ({
    id: name,
    at: {
      part,
      align: { x: "max", y: "max" },
      offset: { x: scaled(-1, from) },
      facing: { out: { x: 0, y: 1, z: 0 }, along: across },
    },
    width,
  });
  const places = (
    [
      { from: "cut", reason: "The line lies on the board." },
      { from: "hold", reason: "The hand holds the board itself." },
    ] as const
  ).filter(({ from }) => fixed[from] !== undefined);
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
      choices: { kind: { value: "board", options: woodStockOptions } },
      constraints: places.map(({ from, reason }) => ({
        terms: { length: 1, [from]: -1 },
        minimum: 0,
        ...(from === "cut" && { open: "minimum" as const }),
        reason,
      })),
    },
    parts: [piece("board", kept), ...(lined ? [piece("offcut", cut)] : [])],
    connections: [
      {
        parent: { part: null, offset: { x: scaled(-0.5, length) } },
        child: { part: "board", align: { x: "min", y: "min" } },
      },
      ...(lined
        ? [
            {
              parent: { part: null, offset: { x: scaled(0.5, length) } },
              child: { part: "offcut", align: { x: "max", y: "min" } },
            } as const,
          ]
        : []),
    ],
    ...(lined
      ? {
          joints: [
            {
              id: "cut",
              kind: "hinge",
              at: { part: "board", align: { x: "max" } },
              carries: ["offcut"],
              rides: null,
            } as const,
          ],
          rig: {
            loose: [{ type: "joints", id: "wood", joints: ["cut"] } as const],
          },
        }
      : {}),
    sites: touching([
      {
        id: "top",
        outline: "face",
        at: { part: "board", align: { y: "max" } },
      },
      end("measureEnd", measured, 1),
      end("farEnd", "board", -1),
      ...(lined ? [inward("cutLine", "board", 0)] : []),
      ...(hold === undefined
        ? []
        : [
            ...(lined
              ? [
                  {
                    ...inward("grip", "board", difference<Dimension>(quantity("hold"), cut)),
                    enabled: difference<Dimension>(1, onOffcut),
                  },
                  { ...inward("grip", "offcut", quantity("hold")), enabled: onOffcut },
                ]
              : [inward("grip", "board", quantity("hold"))]),
          ]),
      {
        id: "edge",
        symmetry: "none",
        at: {
          part: "board",
          align: { z: "max" },
          facing: { out: across, along: { x: 1, y: 0, z: 0 } },
        },
        aperture: thickness,
        length: kept,
      },
    ]),
    stands: true,
    physics: { mass: { dimension: "mass" }, material: "wood" },
  };
}
type Affordance = AutoMovieArchetypeWoodStock.Affordance;

type Dimension = AutoMovieArchetypeWoodStock.Dimension;
type Site = IAutoMovieModelDeclaration.INode<
  IAutoMovieModelSite<Affordance>,
  Dimension
>;
