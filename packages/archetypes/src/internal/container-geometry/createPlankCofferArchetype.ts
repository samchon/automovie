import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import type {
  IAutoMovieModelConnection,
  IAutoMovieModelElement,
} from "@automovie/interface";

import type { AutoMovieArchetypePlankCoffer } from "../../models/props/container/AutoMovieArchetypePlankCoffer";
import { SCENIC_CONTAINER_NAMES } from "./SCENIC_CONTAINER_NAMES";
import { declareScenicSupport } from "./declareScenicSupport";
import { drawScenicContainer } from "./drawScenicContainer";

/** The lid's height as a share of the coffer's. */
const LID: number = 0.15;
const PLANKS = [
  { id: "plank-0", color: "#72543b", under: null },
  { id: "plank-1", color: "#927051", under: "plank-0" },
  { id: "plank-2", color: "#816043", under: "plank-1" },
] as const;

/** A closed chest of three stacked planks under an overhanging lid. */
export function createPlankCofferArchetype(
  params: AutoMovieArchetypePlankCoffer.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypePlankCoffer.Affordance,
  AutoMovieArchetypePlankCoffer.Dimension
> {
  const width = { dimension: "width" } as const;
  const depth = { dimension: "depth" } as const;
  const height = { dimension: "height" } as const;
  const mass = { dimension: "mass" } as const;
  const share = (size: typeof width | typeof depth | typeof height, factor: number) => ({ operator: "*", left: factor, right: size } as const);
  const plankWidth = share(width, 0.94);
  const plankHeight = share(height, (1 - LID) / PLANKS.length);
  const plankDepth = share(depth, 0.9);
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "scenicContainer",
    name: SCENIC_CONTAINER_NAMES.plankCoffer,
    draw: drawScenicContainer("plankCoffer", params, seed),
    parts: [
      ...PLANKS.map(
        (plank): IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, AutoMovieArchetypePlankCoffer.Dimension> => ({
          id: plank.id,
          shape: {
            type: "box",
            width: plankWidth,
            height: plankHeight,
            depth: plankDepth,
          },
          color: plank.color,
        }),
      ),
      {
        id: "lid",
        shape: { type: "box", width, height: share(height, LID), depth },
        color: "#614834",
      },
    ],
    connections: [
      ...PLANKS.map(
        (plank): IAutoMovieModelDeclaration.INode<IAutoMovieModelConnection, AutoMovieArchetypePlankCoffer.Dimension> => ({
          parent:
            plank.under === null
              ? { part: null }
              : { part: plank.under, align: { y: "max" } },
          child: { part: plank.id, align: { y: "min" } },
        }),
      ),
      {
        parent: { part: "plank-2", align: { y: "max" } },
        child: { part: "lid", align: { y: "min" } },
      },
    ],
    sites: [declareScenicSupport("top", "lid")],
    physics: { mass, material: "composite", acoustic: "wood" },
  };
}
