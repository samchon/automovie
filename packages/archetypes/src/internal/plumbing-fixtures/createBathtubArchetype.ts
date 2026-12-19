import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
} from "@automovie/interface";

import type { AutoMovieArchetypeBathtub } from "../../models/architecture/interior/AutoMovieArchetypeBathtub";
import type { AutoMovieArchetypeSanitary } from "../../models/architecture/interior/AutoMovieArchetypeSanitary";
import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import { SANITARY_CONSTRUCTION_CHINA as CHINA } from "./SANITARY_CONSTRUCTION_CHINA";
import { drawSanitary } from "./drawSanitary";

/** A wall-backed bathtub with a front rim and a well floor. */
export function createBathtubArchetype(
  params: AutoMovieArchetypeBathtub.IParams = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeBathtub.Affordance,
  AutoMovieArchetypeBathtub.Dimension
> {
  const dimensions = AutoMovieCoreModelCompiler.draw(
    drawSanitary("bathtub", params, seed),
  );
  if (!dimensions.success) return dimensions;
  return AutoMovieArchetype.compile(
    declareBathtub(dimensions.value, params.id),
  );
}

/**
 * A floor slab and four walls up to the rim round a well centred in the plan.
 *
 * The well's floor stands the sheet's water depth below the rim: the depth to
 * the overflow, so the true floor lies a little lower.
 */
function declareBathtub(
  dimensions: IAutoMovieModelDimensions<
    AutoMovieArchetypeSanitary.Dimension,
    object
  >,
  id: string | undefined,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeBathtub.Affordance,
  AutoMovieArchetypeSanitary.Dimension
> {
  const { rim, length, width, waterDepth, wellLength, wellWidth, mass } =
    dimensions.values as Readonly<
      Record<AutoMovieArchetypeSanitary.Dimension, number>
    >;
  const law = (
    terms: Parameters<typeof AutoMovieCoreModelCompiler.derive>[0]["terms"],
  ): number =>
    AutoMovieCoreModelCompiler.derive(
      { terms },
      { rim, length, width, waterDepth, wellLength, wellWidth },
    );
  const end: number = law([
    { factor: 0.5, powers: { length: 1 } },
    { factor: -0.5, powers: { wellLength: 1 } },
  ]);
  const side: number = law([
    { factor: 0.5, powers: { width: 1 } },
    { factor: -0.5, powers: { wellWidth: 1 } },
  ]);
  const floor: number = law([
    { factor: 1, powers: { rim: 1 } },
    { factor: -1, powers: { waterDepth: 1 } },
  ]);
  const sitting: number = law([{ factor: 0.5, powers: { wellLength: 1 } }]);
  return {
    id,
    name: "bath",
    dimensions,
    parts: [
      {
        id: "floor",
        shape: {
          type: "box",
          width: length,
          height: floor,
          depth: width,
        },
        color: CHINA,
      },
      {
        id: "back",
        shape: { type: "box", width: length, height: waterDepth, depth: side },
        color: CHINA,
      },
      {
        id: "apron",
        shape: { type: "box", width: length, height: waterDepth, depth: side },
        color: CHINA,
      },
      {
        id: "end-left",
        shape: {
          type: "box",
          width: end,
          height: waterDepth,
          depth: wellWidth,
        },
        color: CHINA,
      },
      {
        id: "end-right",
        shape: {
          type: "box",
          width: end,
          height: waterDepth,
          depth: wellWidth,
        },
        color: CHINA,
      },
    ],
    connections: [
      {
        parent: { part: null },
        child: { part: "floor", align: { y: "min", z: "min" } },
      },
      {
        parent: { part: "floor", align: { y: "max", z: "min" } },
        child: { part: "back", align: { y: "min", z: "min" } },
      },
      {
        parent: { part: "floor", align: { y: "max", z: "max" } },
        child: { part: "apron", align: { y: "min", z: "max" } },
      },
      {
        parent: { part: "floor", align: { x: "max", y: "max" } },
        child: { part: "end-left", align: { x: "max", y: "min" } },
      },
      {
        parent: { part: "floor", align: { x: "min", y: "max" } },
        child: { part: "end-right", align: { x: "min", y: "min" } },
      },
    ],
    sites: [
      {
        id: "rim",
        kind: "ledge",
        at: { part: "apron", align: { y: "max", z: "max" } },
        length,
      },
      {
        id: "edge",
        kind: "ledge",
        at: { part: "apron", align: { y: "max", z: "max" } },
        length,
      },
      {
        id: "top",
        kind: "surface",
        at: { part: "apron", align: { y: "max" } },
        width: length,
        depth: side,
      },
      {
        id: "bottom",
        kind: "surface",
        at: { part: "floor", align: { y: "max" } },
        width: wellLength,
        depth: wellWidth,
      },
      {
        id: "seat",
        kind: "seat",
        at: {
          part: "floor",
          align: { y: "max" },
          facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 1, z: 0 } },
        },
        depth: sitting,
        width: wellWidth,
        back: waterDepth,
      },
      {
        id: "backrest",
        kind: "surface",
        at: {
          part: "end-right",
          align: { x: "max" },
          facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 1, z: 0 } },
        },
        width: wellWidth,
        depth: waterDepth,
      },
    ],
    physics: { mass, material: "composite", acoustic: "metal" },
  };
}
