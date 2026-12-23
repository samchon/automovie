import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeVessel } from "../../models/props/container/AutoMovieArchetypeVessel";
import { VESSEL_WALL } from "./VESSEL_WALL";

type Dimension = AutoMovieArchetypeVessel.Dimension;

/** An open vessel's round floor and wall, its rim and its supported inside. */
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

/**
 * The floor, wall, rim and inside every vessel shares.
 *
 * @param foot The floor's diameter as a share of the rim's. The wall flares
 *   straight from the one to the other.
 */
export function declareVesselWell(color: string, foot: number): IVesselWell {
  const radius: IAutoMovieModelDeclaration.IArithmetic<Dimension> = {
    operator: "*",
    left: { dimension: "diameter" },
    right: 0.5,
  };
  const base: IAutoMovieModelDeclaration.IArithmetic<Dimension> = {
    operator: "*",
    left: radius,
    right: foot,
  };
  const height: IAutoMovieModelDeclaration.IQuantity<Dimension> = {
    dimension: "height",
  };
  const tall: IAutoMovieModelDeclaration.IArithmetic<Dimension> = {
    operator: "-",
    left: height,
    right: VESSEL_WALL,
  };
  return {
    parts: [
      {
        id: "floor",
        shape: { type: "cylinder", radius: base, height: VESSEL_WALL },
        color,
      },
      {
        id: "wall",
        shape: {
          type: "tube",
          segments: 32,
          stations: [
            { y: 0, outer: base, inner: within(base) },
            { y: tall, outer: radius, inner: within(radius) },
          ],
        },
        color,
      },
    ],
    connections: [
      { parent: { part: null }, child: { part: "floor", align: { y: "min" } } },
      {
        parent: { part: "floor", align: { y: "max" } },
        child: { part: "wall", align: { y: "min" } },
      },
    ],
    sites: [
      {
        id: "rim",
        kind: "surface",
        at: { part: null, offset: { y: height } },
        width: { dimension: "diameter" },
        depth: { dimension: "diameter" },
      },
      {
        id: "inside",
        kind: "surface",
        at: { part: "floor", align: { y: "max" } },
        materialPart: "floor",
        cover: { clear: ["wall"] },
      },
    ],
  };
}

/** The wall's inner radius under one outer radius. */
function within(
  outer: IAutoMovieModelDeclaration.IArithmetic<Dimension>,
): IAutoMovieModelDeclaration.IArithmetic<Dimension> {
  return { operator: "-", left: outer, right: VESSEL_WALL };
}
