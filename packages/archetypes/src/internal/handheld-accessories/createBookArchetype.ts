import { AutoMovieCoreModelCompiler } from "@automovie/core";

import { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import type { AutoMovieArchetypeBook } from "../../props/household/AutoMovieArchetypeBook";
import { sumArchetypeTerms } from "../model-assembly/sumArchetypeTerms";
import type { IStationeryDrawParams } from "./IStationeryDrawParams";
import { STATIONERY_DRAW_BANDS } from "./STATIONERY_DRAW_BANDS";
import { STATIONERY_DRAW_NAMES } from "./STATIONERY_DRAW_NAMES";
import { drawStationery } from "./drawStationery";

/** One leaf takes the thinnest paper's thickness out of the closed book's. */
const LEAF: number = STATIONERY_DRAW_BANDS.paper.thickness!.minimum;

/** A closed book resting on its back, its spine at `-X`. */
export function createBookArchetype(
  params: Pick<
    IStationeryDrawParams,
    "id" | "width" | "length" | "thickness" | "mass"
  > = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeBook.Affordance,
  AutoMovieArchetypeBook.Dimension
> {
  const dimensions = AutoMovieCoreModelCompiler.draw(
    drawStationery("book", params, seed),
  );
  if (!dimensions.success) return dimensions;
  const { width, length, thickness, mass } = dimensions.value
    .values as Readonly<Record<AutoMovieArchetypeBook.Dimension, number>>;
  // The front cover takes what the back cover and the leaf leave of the book.
  const cover: number = AutoMovieCoreModelCompiler.derive(
    { terms: [{ factor: 0.5, powers: { thickness: 1 } }, { factor: -LEAF }] },
    { thickness },
  );
  const spine = {
    part: "back",
    align: { x: "min", y: "max" },
  } as const;
  return AutoMovieArchetype.compile({
    id: params.id,
    name: STATIONERY_DRAW_NAMES.book,
    dimensions: dimensions.value,
    parts: [
      {
        id: "back",
        shape: {
          type: "box",
          width,
          height: sumArchetypeTerms([0.5, thickness]),
          depth: length,
        },
        color: "#7a3b2e",
      },
      {
        id: "front",
        shape: {
          type: "box",
          width,
          height: cover,
          depth: length,
        },
        color: "#8d4636",
      },
      {
        id: "leaf",
        shape: { type: "box", width, height: LEAF, depth: length },
        color: "#f4f2ec",
      },
    ],
    connections: [
      { parent: { part: null }, child: { part: "back", align: { y: "min" } } },
      {
        parent: { part: "back", align: { y: "max" } },
        child: { part: "leaf", align: { y: "min" } },
      },
      {
        parent: { part: "leaf", align: { y: "max" } },
        child: { part: "front", align: { y: "min" } },
      },
    ],
    joints: [
      {
        id: "hinge",
        kind: "hinge",
        at: { ...spine, facing: { out: { x: 0, y: 0, z: 1 } } },
        travel: 180,
        carries: ["front"],
      },
      {
        id: "page",
        kind: "hinge",
        at: {
          ...spine,
          offset: { y: LEAF / 2 },
          facing: { out: { x: 0, y: 0, z: 1 } },
        },
        travel: 180,
        carries: ["leaf"],
      },
    ],
    sites: [
      {
        id: "page-edge",
        kind: "handle",
        symmetry: "none",
        at: {
          part: "leaf",
          align: { x: "max" },
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        grip: "precision",
        aperture: LEAF,
      },
      {
        // The spine edge stays where it is when the book opens.
        id: "grip",
        kind: "handle",
        symmetry: "none",
        at: {
          ...spine,
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        grip: "power",
        aperture: thickness,
        length,
      },
      {
        id: "face",
        kind: "surface",
        direction: "normal",
        at: { part: "front", align: { y: "max" } },
        width,
        depth: length,
      },
      {
        id: "edge",
        kind: "handle",
        symmetry: "none",
        at: {
          part: "front",
          align: { x: "max" },
          facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        grip: "precision",
        length,
      },
    ],
    physics: { mass, material: "composite", acoustic: "plastic" },
  });
}
