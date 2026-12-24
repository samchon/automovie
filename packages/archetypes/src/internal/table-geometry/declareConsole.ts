import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelElement,
} from "@automovie/interface";

import type { AutoMovieArchetypeConsole } from "../../models/furniture/AutoMovieArchetypeConsole";
import { MATERIAL_DENSITIES } from "../authored-measures/MATERIAL_DENSITIES";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { touching } from "../contact-surfaces/touching";

type Dimension = AutoMovieArchetypeConsole.Dimension;
type Node<T> = IAutoMovieModelDeclaration.INode<T, Dimension>;

const GREY: string = "#5a5f66";
const PANELS = [
  { id: "panel-left", edge: "max" },
  { id: "panel-right", edge: "min" },
] as const;

/**
 * A steel equipment bay with its back at Z zero, and before it a work surface
 * whose two end panels leave the operator's legs free.
 */
export function declareConsole(
  params: AutoMovieArchetypeConsole.IParams,
  draw: IAutoMovieModelDraw<Dimension>,
): IAutoMovieModelDeclaration<AutoMovieArchetypeConsole.Affordance, Dimension> {
  const width = quantity<Dimension>("width");
  const height = quantity<Dimension>("height");
  const reach = quantity<Dimension>("reach");
  const slab = quantity<Dimension>("slab");
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "console",
    name:
      params.size === undefined || params.size === "specimen"
        ? "control console"
        : `control console ${params.size}`,
    draw,
    parts: [
      {
        id: "surface",
        shape: { type: "box", width, height: slab, depth: reach },
        color: "#c9c4b8",
        surface: "wood",
        density: MATERIAL_DENSITIES.birch,
      },
      ...PANELS.map(
        (panel): Node<IAutoMovieModelElement> => ({
          id: panel.id,
          shape: {
            type: "box",
            width: quantity<Dimension>("panel"),
            height: difference(height, slab),
            depth: reach,
          },
          color: GREY,
          surface: "wood",
          density: MATERIAL_DENSITIES.birch,
        }),
      ),
      {
        id: "equipment",
        shape: {
          type: "box",
          width,
          height,
          depth: difference(quantity<Dimension>("depth"), reach),
        },
        hollow: quantity<Dimension>("sheet"),
        color: GREY,
        surface: "steel",
        density: MATERIAL_DENSITIES.steel,
      },
    ],
    connections: [
      {
        parent: { part: null },
        child: { part: "equipment", align: { y: "min", z: "min" } },
      },
      {
        parent: { part: "equipment", align: { y: "max", z: "max" } },
        child: { part: "surface", align: { y: "max", z: "min" } },
      },
      ...PANELS.map(
        (panel): Node<IAutoMovieModelConnection> => ({
          parent: { part: "surface", align: { x: panel.edge, y: "min" } },
          child: { part: panel.id, align: { x: panel.edge, y: "max" } },
        }),
      ),
    ],
    sites: touching([
      {
        id: "surface",
        kind: "surface",
        at: { part: "surface", align: { y: "max" } },
        width,
        depth: reach,
      },
      {
        id: "edge",
        kind: "ledge",
        at: { part: "surface", align: { y: "max", z: "max" } },
        length: width,
      },
    ]),
    physics: {
      mass: quantity<Dimension>("mass"),
      material: "composite",
      acoustic: "metal",
    },
  };
}
