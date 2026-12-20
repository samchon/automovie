import type { StationeryDrawDimension } from "./StationeryDrawDimension";
import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import type { AutoMovieArchetypeBook } from "../../models/props/household/AutoMovieArchetypeBook";
import { STATIONERY_DRAW_NAMES } from "./STATIONERY_DRAW_NAMES";
import { drawStationery } from "./drawStationery";


/** A closed book resting on its back, its spine at `-X`. */
export function createBookArchetype(
  params: AutoMovieArchetypeBook.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeBook.Affordance,
  StationeryDrawDimension
> {
  const length = { dimension: "length" } as const;
  const width = { dimension: "width" } as const;
  const thickness = { dimension: "thickness" } as const;
  const leaf = { dimension: "leaf" } as const;
  const mass = { dimension: "mass" } as const;
  const { location, id, ...fixed } = params;
  const draw = drawStationery("book", fixed, seed);
  // Both halves of the book close around the turning leaf.
  const cover = { operator: "*", left: 0.5, right: { operator: "-", left: thickness, right: leaf } } as const;
  const spine = {
    part: "back", align: { x: "min", y: "max" },
    offset: { y: { operator: "*", left: 0.5, right: leaf } },
  } as const;
  return {
    type: "model", location, id: id ?? "stationery",
    name: STATIONERY_DRAW_NAMES.book,
    draw,
    parts: [
      {
        id: "back",
        shape: {
          type: "box",
          width,
          height: cover,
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
        shape: { type: "box", width, height: leaf, depth: length },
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
        aperture: leaf,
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
  };
}
