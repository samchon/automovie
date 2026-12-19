import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type { IAutoMovieModelShapeStrut } from "@automovie/interface";

import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import type { AutoMovieArchetypeLantern } from "../../models/props/equipment/AutoMovieArchetypeLantern";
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
  const side: number = 0.5 * base;
  const globed: number = 0.5 * shade;
  const lid = { part: "fount", align: { y: "max" } } as const;
  const crown = { part: "globe", align: { y: "max" } } as const;
  // The bail is held at its middle, the frame kept square to the model.
  const hold = {
    part: "bail",
    axes: "model",
    facing: { out: { x: 0, y: 1, z: 0 } },
  } as const;
  // The raised height is read at the top of the wire.
  const hang: number = AutoMovieCoreModelCompiler.derive(
    { terms: [{ factor: 1, powers: { bail: 1 } }, { factor: -wire / 2 }] },
    { bail },
  );
  // A side wire rises from the fount's rim to the raised bail.
  const wireOf = (x: "min" | "max"): Pick<IAutoMovieModelShapeStrut, "from" | "to"> => ({
    from: { part: "fount", align: { x, y: "max" } },
    to: { part: "fount", align: { x, y: "min" }, axes: "model", offset: { y: hang } },
  });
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
          from: lid,
          to: { ...lid, offset: { y: height } },
        },
        color: "#e8eef0",
        opacity: globe,
      },
      {
        id: "cap",
        shape: {
          type: "strut",
          radius: LIGHT_GLOBE_TOP / 2,
          from: crown,
          to: { part: null, offset: { y: overall } },
        },
        color: TIN,
      },
      {
        id: "bailLeft",
        shape: {
          type: "strut",
          radius: wire / 2,
          ...wireOf("max"),
        },
        color: WIRE,
      },
      {
        id: "bailRight",
        shape: {
          type: "strut",
          radius: wire / 2,
          ...wireOf("min"),
        },
        color: WIRE,
      },
      {
        id: "bail",
        shape: {
          type: "strut",
          radius: wire / 2,
          from: { part: "bailRight", align: { y: "max" } },
          to: { part: "bailLeft", align: { y: "max" } },
        },
        color: WIRE,
      },
    ],
    sites: [
      {
        id: "grip",
        kind: "handle",
        symmetry: "round",
        at: hold,
        grip: "hook",
        aperture: wire,
        length: base,
      },
      { id: "hook", kind: "hook", at: hold },
      {
        id: "light",
        kind: "socket",
        direction: "along",
        at: lid,
      },
    ],
    physics: { mass, material: "composite", acoustic: "metal" },
  });
}
