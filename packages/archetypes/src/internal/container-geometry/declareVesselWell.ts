import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeVessel } from "../../models/props/container/AutoMovieArchetypeVessel";
import { VESSEL_WALL } from "./VESSEL_WALL";

type Dimension = AutoMovieArchetypeVessel.Dimension;

const WALLS = [
  { id: "wallFront", edge: { z: "max" } },
  { id: "wallBack", edge: { z: "min" } },
  { id: "wallLeft", edge: { x: "max" } },
  { id: "wallRight", edge: { x: "min" } },
] as const;

/** An open vessel's round floor, four walls, rim and supported inside. */
interface IVesselWell {
  parts: readonly IAutoMovieModelDeclaration.INode<
    IAutoMovieModelElement,
    Dimension
  >[];
  connections: readonly IAutoMovieModelDeclaration.INode<
    IAutoMovieModelConnection,
    Dimension
  >[];
  sites: readonly IAutoMovieModelDeclaration.INode<
    IAutoMovieModelSite<"rim" | "inside">,
    Dimension
  >[];
}

/** The floor, walls, rim and inside every vessel shares. */
export function declareVesselWell(color: string): IVesselWell {
  const diameter: IAutoMovieModelDeclaration.IQuantity<Dimension> = {
    dimension: "diameter",
  };
  const height: IAutoMovieModelDeclaration.IQuantity<Dimension> = {
    dimension: "height",
  };
  const radius: IAutoMovieModelDeclaration.IArithmetic<Dimension> = {
    operator: "*",
    left: diameter,
    right: 0.5,
  };
  const tall: IAutoMovieModelDeclaration.IArithmetic<Dimension> = {
    operator: "-",
    left: height,
    right: VESSEL_WALL,
  };
  const inner: IAutoMovieModelDeclaration.IArithmetic<Dimension> = {
    operator: "-",
    left: diameter,
    right: 2 * VESSEL_WALL,
  };
  return {
    parts: [
      {
        id: "floor",
        shape: { type: "cylinder", radius, height: VESSEL_WALL },
        color,
      },
      ...WALLS.map(
        (
          wall,
        ): IAutoMovieModelDeclaration.INode<
          IAutoMovieModelElement,
          Dimension
        > => ({
          id: wall.id,
          shape: {
            type: "box",
            width: "z" in wall.edge ? diameter : VESSEL_WALL,
            height: tall,
            depth: "z" in wall.edge ? VESSEL_WALL : inner,
          },
          color,
        }),
      ),
    ],
    connections: [
      { parent: { part: null }, child: { part: "floor", align: { y: "min" } } },
      ...WALLS.map(
        (
          wall,
        ): IAutoMovieModelDeclaration.INode<
          IAutoMovieModelConnection,
          Dimension
        > => ({
          parent: { part: "floor", align: { ...wall.edge, y: "max" } },
          child: { part: wall.id, align: { ...wall.edge, y: "min" } },
        }),
      ),
    ],
    sites: [
      {
        id: "rim",
        kind: "surface",
        at: { part: null, offset: { y: height } },
        width: diameter,
        depth: diameter,
      },
      {
        id: "inside",
        kind: "surface",
        at: { part: "floor", align: { y: "max" } },
        materialPart: "floor",
        cover: { clear: WALLS.map((wall) => wall.id) },
      },
    ],
  };
}
