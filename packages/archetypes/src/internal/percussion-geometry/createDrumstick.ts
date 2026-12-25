import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeDrumstick } from "../../models/music/AutoMovieArchetypeDrumstick";
import { touching } from "../contact-surfaces/touching";
import { DRUMSTICK_COLOR } from "./DRUMSTICK_COLOR";

/**
 * A wooden drumstick along +Y, with its butt at the origin.
 *
 * The caller authors the shoulder, the bead, the grip's place and the mass, and
 * may state the length, the diameter and the colour of another stick than the
 * 5A. The shoulder tapers from the shaft to the bead. `face` is the bead's
 * tangent point on +Z. The hand closes round the shaft itself.
 *
 * @reference Vic Firth, American Classic 5A,
 *   https://vicfirth.com/products/american-classicr-5a-doubleglaze-double-coat-of-lacquer-finish:
 *   the overall length, 16 in, and the shaft's diameter, 0.565 in.
 */
export function createDrumstick(
  params: AutoMovieArchetypeDrumstick.IParams,
): IAutoMovieModelDeclaration<AutoMovieArchetypeDrumstick.Affordance, never> {
  const length: number = params.length ?? 16 * AutoMovieArchetypeUnits.INCH;
  const diameter: number = params.diameter ??
    0.565 * AutoMovieArchetypeUnits.INCH;
  const { bead } = params;
  const shaft: number = params.shaftFraction * length;
  const color: string = params.color ?? DRUMSTICK_COLOR;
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
          to: { part: null, offset: { y: shaft } },
        },
        color,
      },
      {
        id: "neck",
        // Into the bead's centre, so that no gap opens round its narrow end.
        shape: {
          type: "tube",
          stations: [
            { y: 0, outer: diameter / 2 },
            { y: length - bead - shaft, outer: (diameter / 2) * params.neckRatio },
          ],
        },
        color,
      },
      { id: "bead", shape: { type: "sphere", radius: bead }, color },
    ],
    fits: [{ parts: ["neck", "bead"], depth: bead }],
    connections: [
      {
        parent: { part: null, offset: { y: length } },
        child: { part: "bead", align: { y: "max" } },
      },
      {
        parent: { part: "shaft", align: { y: "max" } },
        child: { part: "neck", align: { y: "min" } },
      },
    ],
    // The neck parts the bead from the shaft.
    relations: [{ type: "apart", things: ["bead"], from: ["shaft"] }],
    sites: touching([
      {
        id: "grip",
        symmetry: "round",
        at: {
          part: "shaft",
          align: { y: "min" },
          offset: { y: params.grip },
          facing: { out: { x: 0, y: 0, z: -1 }, along: "y" },
        },
        aperture: diameter,
      },
      {
        id: "face",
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
