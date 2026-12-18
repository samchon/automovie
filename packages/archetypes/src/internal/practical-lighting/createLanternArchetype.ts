import { AutoMovieCoreModelCompiler } from "@automovie/core";

import { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import type { AutoMovieArchetypeLantern } from "../../props/equipment/AutoMovieArchetypeLantern";
import { sumArchetypeTerms } from "../model-assembly/sumArchetypeTerms";
import { LIGHT_GLOBE_TOP } from "./LIGHT_GLOBE_TOP";
import { LIGHT_LANTERN_ESTIMATES } from "./LIGHT_LANTERN_ESTIMATES";
import { drawLight } from "./drawLight";

/** The painted tin of the fount and the cap. */
const TIN: string = "#9c2a22";

/** The bail's wire. */
const WIRE: string = "#4a4d50";

/** A hurricane lantern standing on its fount with its bail raised along X. */
export function createLanternArchetype(
  params: AutoMovieArchetypeLantern.IParams = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeLantern.Affordance,
  AutoMovieArchetypeLantern.Dimension
> {
  const dimensions = AutoMovieCoreModelCompiler.draw(
    drawLight("lantern", params, seed),
  );
  if (!dimensions.success) return dimensions;
  const { overall, bail, base, height, shade, mass } = dimensions.value
    .values as Readonly<Record<AutoMovieArchetypeLantern.Dimension, number>>;
  const { fount, wire, globe } = LIGHT_LANTERN_ESTIMATES;
  const crown: number = AutoMovieCoreModelCompiler.derive(
    { terms: [{ factor: 1, powers: { height: 1 } }, { factor: fount }] },
    { height },
  );
  const side: number = sumArchetypeTerms([0.5, base]);
  const other: number = sumArchetypeTerms([-1, side]);
  const globed: number = sumArchetypeTerms([0.5, shade]);
  // The raised height is read at the top of the wire.
  const hang: number = AutoMovieCoreModelCompiler.derive(
    { terms: [{ factor: 1, powers: { bail: 1 } }, { factor: -wire / 2 }] },
    { bail },
  );
  return AutoMovieArchetype.compile({
    id: params.id,
    name: "lantern",
    dimensions: dimensions.value,
    parts: [
      {
        id: "fount",
        shape: {
          type: "strut",
          radius: side,
          from: { part: null },
          to: { part: null, offset: { y: fount } },
        },
        color: TIN,
      },
      {
        id: "globe",
        shape: {
          type: "strut",
          radius: globed,
          from: { part: null, offset: { y: fount } },
          to: { part: null, offset: { y: crown } },
        },
        color: "#e8eef0",
        opacity: globe,
      },
      {
        id: "cap",
        shape: {
          type: "strut",
          radius: LIGHT_GLOBE_TOP / 2,
          from: { part: null, offset: { y: crown } },
          to: { part: null, offset: { y: overall } },
        },
        color: TIN,
      },
      {
        id: "bailLeft",
        shape: {
          type: "strut",
          radius: wire / 2,
          from: { part: null, offset: { x: side, y: fount } },
          to: { part: null, offset: { x: side, y: hang } },
        },
        color: WIRE,
      },
      {
        id: "bailRight",
        shape: {
          type: "strut",
          radius: wire / 2,
          from: { part: null, offset: { x: other, y: fount } },
          to: { part: null, offset: { x: other, y: hang } },
        },
        color: WIRE,
      },
      {
        id: "bail",
        shape: {
          type: "strut",
          radius: wire / 2,
          from: { part: null, offset: { x: other, y: hang } },
          to: { part: null, offset: { x: side, y: hang } },
        },
        color: WIRE,
      },
    ],
    sites: [
      {
        id: "grip",
        kind: "handle",
        symmetry: "round",
        at: { part: null, offset: { y: hang } },
        grip: "hook",
        aperture: wire,
        length: base,
      },
      { id: "hook", kind: "hook", at: { part: null, offset: { y: hang } } },
      {
        id: "light",
        kind: "socket",
        direction: "along",
        at: { part: null, offset: { y: fount } },
      },
    ],
    physics: { mass, material: "composite", acoustic: "metal" },
  });
}
