import { AutoMovieCoreModelCompiler } from "@automovie/core";

import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import type { AutoMovieArchetypeInfant } from "../../models/props/equipment/AutoMovieArchetypeInfant";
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
  // The bundle is what the head leaves of the crown-to-seat length.
  const body: number = AutoMovieCoreModelCompiler.derive(
    {
      terms: [
        { factor: 1, powers: { length: 1 } },
        { factor: -1, powers: { head: 1 } },
      ],
    },
    { length, head },
  );
  const back: number = AutoMovieCoreModelCompiler.derive(
    { terms: [{ factor: 0.55, powers: { body: 1 } }] },
    { body },
  );
  const face = (share: number): number =>
    AutoMovieCoreModelCompiler.derive(
      { terms: [{ factor: share, powers: { head: 1 } }] },
      { head },
    );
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
        shape: { type: "sphere", radius: face(0.5) },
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
          offset: { y: back },
          facing: behind,
        },
        width: 0.12,
      },
      {
        id: "mouth",
        kind: "socket",
        at: {
          part: "head",
          offset: { y: face(-0.1), z: face(0.45) },
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 0, y: 1, z: 0 } },
        },
      },
      { id: "head", kind: "socket", at: { part: "head" } },
    ],
    physics: { mass, material: "fabric" },
  });
}
