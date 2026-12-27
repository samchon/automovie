import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeBook } from "../../models/props/household/AutoMovieArchetypeBook";
import { touching } from "../contact-surfaces/touching";
import { boxPart } from "../device-parts/boxPart";
import { BOOK_COLORS } from "./BOOK_COLORS";
import { STATIONERY_DRAW_NAMES } from "./STATIONERY_DRAW_NAMES";
import type { StationeryDrawDimension } from "./StationeryDrawDimension";
import { drawStationery } from "./drawStationery";

/**
 * A closed book resting on its back, its spine at `-X`. Between two covers lie
 * the back pages, one turning leaf and the front pages.
 */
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
  const cover = { dimension: "cover" } as const;
  const { location, id, colors: own, ...fixed } = params;
  const colors = { ...BOOK_COLORS, ...own };
  // Both halves of the pages close around the turning leaf.
  const pages = {
    operator: "-",
    left: {
      operator: "*",
      left: 0.5,
      right: { operator: "-", left: thickness, right: leaf },
    },
    right: cover,
  } as const;
  const spine = {
    part: "back",
    align: { x: "min", y: "max" },
    offset: { y: { operator: "*", left: 0.5, right: leaf } },
  } as const;
  const upright = { out: { x: 0, y: 0, z: 1 } } as const;
  const sheets = ([
    ["backCover", cover, "cover"],
    ["back", pages, "pages"],
    ["leaf", leaf, "pages"],
    ["front", pages, "pages"],
    ["frontCover", cover, "cover"],
  ] as const).map(([part, thick, look]) => ({
    ...boxPart<StationeryDrawDimension>(part, width, thick, length, colors[look]),
    roughness: FINISH[look],
  }));
  return {
    type: "model", location, id: id ?? "stationery",
    name: STATIONERY_DRAW_NAMES.book,
    draw: {
      ...drawStationery("book", { cover: COVER, ...fixed }, seed),
      constraints: [
        {
          // The thickness is two covers, the pages and the leaf in one line.
          terms: { thickness: 1, leaf: -1, cover: -2 },
          minimum: 0,
          reason: "Pages lie between the two covers.",
        },
      ],
    },
    parts: sheets,
    connections: sheets.map(({ id: part }, index) => ({
      parent: index === 0
        ? { part: null }
        : { part: sheets[index - 1]!.id, align: { y: "max" as const } },
      child: { part, align: { y: "min" as const } },
    })),
    joints: [
      {
        id: "hinge",
        kind: "hinge",
        at: { ...spine, facing: upright },
        travel: 180,
        carries: ["front"],
      },
      {
        // Opens the cover alone, off the pages it lies on.
        id: "cover",
        kind: "hinge",
        at: { part: "front", align: { x: "min", y: "max" }, facing: upright },
        travel: 180,
        carries: ["frontCover"],
        rides: "hinge",
      },
      {
        id: "page",
        kind: "hinge",
        at: { ...spine, facing: upright },
        travel: 180,
        carries: ["leaf"],
      },
    ],
    sites: touching([
      {
        id: "page-edge",
        symmetry: "none",
        at: {
          part: "leaf",
          align: { x: "max" },
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        aperture: leaf,
      },
      {
        // The spine edge stays where it is when the book opens.
        id: "grip",
        symmetry: "none",
        at: {
          ...spine,
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        aperture: thickness,
        length,
      },
      {
        id: "face",
        at: { part: "frontCover", align: { y: "max" } },
        width,
        depth: length,
      },
      {
        id: "edge",
        symmetry: "none",
        at: {
          part: "front",
          align: { x: "max" },
          facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        length,
      },
      {
        id: "cover-edge",
        symmetry: "none",
        at: {
          part: "frontCover",
          align: { x: "max" },
          facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        aperture: cover,
        length,
      },
    ]),
    physics: {
      mass: { dimension: "mass" }, material: "composite", acoustic: "plastic",
    },
  };
}

/** Estimated thickness of a paperback's cover, metres. */
const COVER: number = 0.0003;

/** A laminated card cover and uncoated pages. Estimated. */
const FINISH = { cover: 0.4, pages: 0.9 } as const;
