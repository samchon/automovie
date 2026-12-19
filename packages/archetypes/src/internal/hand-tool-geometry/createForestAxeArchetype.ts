import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelSite,
} from "@automovie/interface";

import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import type { AutoMovieArchetypeForestAxe } from "../../models/props/tool/AutoMovieArchetypeForestAxe";
import { FOREST_AXE_HEAD_THICKNESS } from "./FOREST_AXE_HEAD_THICKNESS";
import { FOREST_AXE_HICKORY } from "./FOREST_AXE_HICKORY";
import type { ILongImplementDrawParams } from "./ILongImplementDrawParams";
import { drawLongImplement } from "./drawLongImplement";

/**
 * A forest axe standing on its head, the edge toward `+Z` and the poll flush
 * with the back of the handle.
 *
 * The head has its read mass. The handle weighs the rest of the axe as a round
 * bar of solid hickory, which gives its diameter.
 */
export function createForestAxeArchetype(
  params: Pick<
    ILongImplementDrawParams,
    "id" | "length" | "edge" | "headLength" | "headMass" | "mass"
  > = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeForestAxe.Affordance,
  AutoMovieArchetypeForestAxe.Dimension
> {
  const dimensions = AutoMovieCoreModelCompiler.draw(
    drawLongImplement("forestAxe", params, seed),
  );
  if (!dimensions.success) return dimensions;
  const values = dimensions.value.values as Readonly<
    Record<AutoMovieArchetypeForestAxe.Dimension, number>
  >;
  const { length, edge, headLength, headMass, mass } = values;
  // The bar both hands take is the handle above the head.
  const bare: number = AutoMovieCoreModelCompiler.derive(
    {
      terms: [
        { factor: 1, powers: { length: 1 } },
        { factor: -1, powers: { edge: 1 } },
      ],
    },
    values,
  );
  const held: IAutoMovieModelAnchor = {
    part: "shaft",
    facing: { out: { x: 0, y: 0, z: -1 }, along: "y" },
  };
  return AutoMovieArchetype.compile({
    id: params.id,
    name: "forestAxe",
    dimensions: dimensions.value,
    parts: [
      {
        id: "head",
        shape: {
          type: "box",
          width: FOREST_AXE_HEAD_THICKNESS,
          height: edge,
          depth: headLength,
        },
        color: "#6c7076",
        mass: headMass,
      },
      {
        id: "shaft",
        shape: {
          type: "strut",
          radius: { after: ["head"], density: FOREST_AXE_HICKORY },
          from: { part: null, offset: { y: edge } },
          to: { part: null, offset: { y: length } },
        },
        color: "#b98d5b",
      },
    ],
    connections: [
      {
        parent: { part: "shaft", align: { y: "min", z: "min" } },
        child: { part: "head", align: { y: "max", z: "min" } },
      },
    ],
    sites: [
      ...(["face", "edge", "strike"] as const).map(
        (id): IAutoMovieModelSite<AutoMovieArchetypeForestAxe.Affordance> => ({
          id,
          kind: "surface",
          direction: "normal",
          at: {
            part: "head",
            align: { z: "max" },
            facing: { out: { x: 0, y: 0, z: 1 }, along: "y" },
          },
          width: edge,
        }),
      ),
      {
        id: "point",
        kind: "surface",
        direction: "along",
        at: { part: null, facing: { out: { x: 0, y: -1, z: 0 } } },
      },
      {
        id: "shaft",
        kind: "bar",
        symmetry: "round",
        at: held,
        grip: "two-hand",
        aperture: { part: "shaft" },
        length: bare,
      },
      {
        id: "grip",
        kind: "handle",
        symmetry: "round",
        at: held,
        grip: "power",
        aperture: { part: "shaft" },
      },
    ],
    physics: { mass, material: "composite", acoustic: "wood" },
  });
}
