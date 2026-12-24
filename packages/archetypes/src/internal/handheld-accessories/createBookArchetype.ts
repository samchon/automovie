import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeBook } from "../../models/props/household/AutoMovieArchetypeBook";
import { touching } from "../contact-surfaces/touching";
import { boxPart } from "../device-parts/boxPart";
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
  const { location, id, ...fixed } = params;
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
  const sheets = [
    boxPart<StationeryDrawDimension>("backCover", width, cover, length, CARD),
    boxPart<StationeryDrawDimension>("back", width, pages, length, PAPER),
    boxPart<StationeryDrawDimension>("leaf", width, leaf, length, PAPER),
    boxPart<StationeryDrawDimension>("front", width, pages, length, PAPER),
    boxPart<StationeryDrawDimension>("frontCover", width, cover, length, CARD),
  ];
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
        at: { part: "frontCover", align: { y: "max" } },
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
      {
        id: "cover-edge",
        kind: "handle",
        symmetry: "none",
        at: {
          part: "frontCover",
          align: { x: "max" },
          facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        grip: "precision",
        aperture: cover,
        length,
      },
    ]),
    physics: {
      mass: { dimension: "mass" }, material: "composite", acoustic: "plastic",
    },
  };
}

/** Authored thickness of a paperback's cover, metres. */
const COVER: number = 0.0003;
const CARD: string = "#8d4636";

const PAPER: string = "#f4f2ec";
