import type { IAutoMovieModelDeclaration } from "@automovie/interface";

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
  params: AutoMovieArchetypeInstrument.ICreateDrumstickParams,
): IAutoMovieModelDeclaration<"grip" | "face", never> {
  const length: number = 0.4064;
  const diameter: number = 0.014351;
  const { bead } = params;
  const color: string = "#c58b54";
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "drumstick",
    name: "drumstick",
    draw: { family: "drumstick", units: {} },
    parts: [
      {
        id: "shaft",
        shape: {
          type: "strut",
          radius: diameter / 2,
          from: { part: null },
          to: { part: null, offset: { y: params.shaftFraction * length } },
        },
        color,
      },
      {
        id: "neck",
        shape: {
          type: "strut",
          radius: (diameter / 2) * params.neckRatio,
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
        symmetry: "round",
        at: {
          part: "shaft",
          align: { y: "min" },
          offset: { y: params.grip, z: bead },
          facing: { out: { x: 0, y: 0, z: -1 }, along: "y" },
        },
        grip: "power",
        aperture: diameter,
      },
      {
        id: "face",
        kind: "surface",
        direction: "normal",
        at: {
          part: "bead",
          align: { z: "max" },
          facing: { out: { x: 0, y: 0, z: 1 }, along: "y" },
        },
      },
    ],
    physics: { mass: params.mass, material: "wood" },
  };
}
