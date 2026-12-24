import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeInstrument } from "../../models/music/AutoMovieArchetypeInstrument";
import { touching } from "../contact-surfaces/touching";

/**
 * A wooden drumstick along +Y, with its butt at the origin.
 *
 * The caller authors the shoulder, the bead, the grip's place and the mass, and
 * may state the length and the diameter of another stick than the 5A. `face` is
 * the bead's tangent point on +Z. The hand closes round the shaft itself.
 *
 * @reference Vic Firth, American Classic 5A,
 *   https://vicfirth.com/products/american-classicr-5a-doubleglaze-double-coat-of-lacquer-finish:
 *   the overall length, 16 in, and the shaft's diameter, 0.565 in.
 */
export function createDrumstick(
  params: AutoMovieArchetypeInstrument.ICreateDrumstickParams,
): IAutoMovieModelDeclaration<"grip" | "face", never> {
  const length: number = params.length ?? 16 * AutoMovieArchetypeUnits.INCH;
  const diameter: number = params.diameter ?? 0.565 * AutoMovieArchetypeUnits.INCH;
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
    // The neck parts the bead from the shaft.
    relations: [{ type: "apart", things: ["bead"], from: ["shaft"] }],
    sites: touching([
      {
        id: "grip",
        kind: "handle",
        symmetry: "round",
        at: {
          part: "shaft",
          align: { y: "min" },
          offset: { y: params.grip },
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
    ]),
    physics: { mass: params.mass, material: "wood" },
  };
}
