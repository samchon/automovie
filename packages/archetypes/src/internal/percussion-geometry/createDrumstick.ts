import { AutoMovieCoreModelCompiler } from "@automovie/core";

import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import type { AutoMovieArchetypeInstrument } from "../../models/music/AutoMovieArchetypeInstrument";

/**
 * A scenic wooden drumstick along +Y, with its butt at the origin. The overall
 * length and shaft diameter follow the Vic Firth American Classic 5A
 * (https://vicfirth.com/products/american-classicr-5a-doubleglaze-double-coat-of-lacquer-finish).
 * The shoulder, spherical bead, grip placement and 50 g mass are scenic
 * estimates. `face` is the bead's tangent point on +Z. The grip frame is offset
 * by the same amount, so the line to the face follows the stick and the shaft
 * clears the head when the bead lands.
 */
export function createDrumstick(
  params: AutoMovieArchetypeInstrument.ICreateDrumstickParams = {},
): AutoMovieArchetype.IConstruction<"grip" | "face", never> {
  const dimensions = AutoMovieCoreModelCompiler.draw<never>({
    family: "drumstick",
    units: {},
  });
  if (!dimensions.success) return dimensions;
  const length: number = 0.4064;
  const diameter: number = 0.014351;
  const bead: number = 0.009;
  const color: string = "#c58b54";
  return AutoMovieArchetype.compile({
    id: params.id,
    name: "drumstick",
    dimensions: dimensions.value,
    parts: [
      {
        id: "shaft",
        shape: {
          type: "strut",
          radius: diameter / 2,
          from: { part: null },
          to: { part: null, offset: { y: 0.8 * length } },
        },
        color,
      },
      {
        id: "neck",
        shape: {
          type: "strut",
          radius: (diameter / 2) * 0.55,
          from: { part: "shaft", align: { y: "max" } },
          to: { part: "bead" },
        },
        color,
      },
      { id: "bead", shape: { type: "sphere", radius: bead }, color },
    ],
    connections: [
      {
        parent: { part: null, offset: { y: length } },
        child: { part: "bead", align: { y: "max" } },
      },
    ],
    sites: [
      {
        id: "grip",
        kind: "handle",
        at: {
          part: "shaft",
          align: { y: "min" },
          offset: { y: 0.105, z: bead },
          facing: { out: { x: 0, y: 0, z: -1 }, along: "y" },
        },
        grip: "power",
        aperture: diameter,
      },
      {
        id: "face",
        kind: "surface",
        at: {
          part: "bead",
          align: { z: "max" },
          facing: { out: { x: 0, y: 0, z: 1 }, along: "y" },
        },
      },
    ],
    physics: { mass: 0.05, material: "wood" },
  });
}
