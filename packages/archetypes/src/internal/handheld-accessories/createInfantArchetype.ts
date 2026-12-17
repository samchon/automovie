import { AutoMovieCoreModelCompiler } from "@automovie/core";

import { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import type { AutoMovieArchetypeInfant } from "../../props/equipment/AutoMovieArchetypeInfant";
import { INFANT_BANDS } from "./INFANT_BANDS";
import { INFANT_UNITS } from "./INFANT_UNITS";

/** The bundle's width and depth, metres. */
const WIDTH: number = 0.14;
const DEPTH: number = 0.12;

/**
 * A swaddled infant: a coarse bundle with a head, carried as a prop. Its seat
 * is the origin, the body runs up `+Y` and the face looks along `+Z`.
 */
export function createInfantArchetype(
  params: AutoMovieArchetypeInfant.IParams = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeInfant.Affordance,
  AutoMovieArchetypeInfant.Dimension
> {
  const dimensions =
    AutoMovieCoreModelCompiler.draw<AutoMovieArchetypeInfant.Dimension>({
      family: "infant",
      units: INFANT_UNITS,
      seed,
      fixed: params,
      bands: INFANT_BANDS,
    });
  if (!dimensions.success) return dimensions;
  const { length, head, mass } = dimensions.value.values as Readonly<
    Record<AutoMovieArchetypeInfant.Dimension, number>
  >;
  const body: number = length - head;
  const behind = {
    out: { x: 0, y: 0, z: -1 },
    along: { x: 0, y: 1, z: 0 },
  } as const;
  return AutoMovieArchetype.compile({
    id: params.id,
    name: "a swaddled infant",
    dimensions: dimensions.value,
    parts: [
      {
        id: "bundle",
        shape: { type: "box", width: WIDTH, height: body, depth: DEPTH },
        color: "#e9e1d3",
        share: 0.75,
      },
      {
        id: "head",
        shape: { type: "sphere", radius: head / 2 },
        color: "#e7c1a3",
        share: 0.25,
      },
    ],
    connections: [
      {
        parent: { part: null },
        child: { part: "bundle", align: { y: "min" } },
      },
      {
        parent: { part: "bundle", align: { y: "max" } },
        child: { part: "head", align: { y: "min" } },
      },
    ],
    sites: [
      {
        id: "seat",
        kind: "handle",
        symmetry: "round",
        at: {
          part: "bundle",
          align: { y: "min" },
          facing: { out: { x: 0, y: -1, z: 0 } },
        },
        grip: "power",
        aperture: DEPTH,
        length: WIDTH,
      },
      {
        id: "nape",
        kind: "surface",
        direction: "normal",
        at: {
          part: "bundle",
          align: { y: "max", z: "min" },
          facing: behind,
        },
        width: 0.08,
      },
      {
        id: "back",
        kind: "surface",
        direction: "normal",
        at: {
          part: "bundle",
          align: { y: "min", z: "min" },
          offset: { y: 0.55 * body },
          facing: behind,
        },
        width: 0.12,
      },
      {
        id: "mouth",
        kind: "socket",
        at: {
          part: "head",
          offset: { y: -0.1 * head, z: 0.45 * head },
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 0, y: 1, z: 0 } },
        },
      },
      { id: "head", kind: "socket", at: { part: "head" } },
    ],
    physics: { mass, material: "fabric" },
  });
}
