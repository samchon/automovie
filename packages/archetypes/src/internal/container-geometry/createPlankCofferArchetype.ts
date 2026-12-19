import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type {
  IAutoMovieModelConnection,
  IAutoMovieModelElement,
} from "@automovie/interface";

import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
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
  params: AutoMovieArchetypePlankCoffer.IParams = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypePlankCoffer.Affordance,
  AutoMovieArchetypePlankCoffer.Dimension
> {
  const dimensions = AutoMovieCoreModelCompiler.draw(
    drawScenicContainer("plankCoffer", params, seed),
  );
  if (!dimensions.success) return dimensions;
  const { width, depth, height, mass } = dimensions.value.values as Readonly<
    Record<AutoMovieArchetypePlankCoffer.Dimension, number>
  >;
  const share = (size: number, factor: number): number =>
    AutoMovieCoreModelCompiler.derive(
      { terms: [{ factor, powers: { size: 1 } }] },
      { size },
    );
  const plankWidth: number = share(width, 0.94);
  const plankHeight: number = share(height, (1 - LID) / PLANKS.length);
  const plankDepth: number = share(depth, 0.9);
  return AutoMovieArchetype.compile({
    id: params.id,
    name: SCENIC_CONTAINER_NAMES.plankCoffer,
    dimensions: dimensions.value,
    parts: [
      ...PLANKS.map(
        (plank): IAutoMovieModelElement => ({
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
        (plank): IAutoMovieModelConnection => ({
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
  });
}
