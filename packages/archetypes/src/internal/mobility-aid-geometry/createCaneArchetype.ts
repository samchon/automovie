import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeCane } from "../../models/props/equipment/AutoMovieArchetypeCane";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { touching } from "../contact-surfaces/touching";
import { CANE_COLORS } from "./CANE_COLORS";
import { drawMobilityAid } from "./drawMobilityAid";

/**
 * An offset walking cane with a handle over its shaft and a downward floor tip,
 * of its maker's shaft or of the author's.
 */
export function createCaneArchetype(
  params: AutoMovieArchetypeCane.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeCane.Affordance,
  AutoMovieArchetypeCane.Dimension
> {
  const colors = { ...CANE_COLORS, ...params.colors };
  const size = quantity<AutoMovieArchetypeCane.Dimension>;
  const diameter = size("diameter");
  const handleLength = size("handleLength");
  const handleDiameter = size("handleDiameter");
  const radius = scaled(0.5, diameter);
  const gripRadius = scaled(0.5, handleDiameter);
  const shaft = difference(size("height"), gripRadius);
  return {
    type: "model",
    id: params.id ?? "mobilityAid",
    location: params.location,
    name: "walking cane",
    draw: drawMobilityAid("cane", params, seed),
    parts: [
      {
        id: "shaft",
        shape: {
          type: "strut",
          radius,
          from: { part: null },
          to: { part: null, offset: { y: shaft } },
        },
        color: colors.shaft,
      },
      {
        id: "handle",
        shape: {
          type: "strut",
          radius: gripRadius,
          from: {
            part: "shaft",
            align: { y: "max" },
            offset: { z: scaled(-1, radius) },
          },
          to: {
            part: "shaft",
            align: { y: "max" },
            offset: { z: difference(handleLength, radius) },
          },
        },
        color: colors.handle,
      },
    ],
    // The shaft ends in the handle's middle.
    fits: [{ parts: ["shaft", "handle"], depth: gripRadius }],
    sites: touching([
      {
        id: "grip",
        symmetry: "round",
        at: {
          part: "handle",
          axes: "model",
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        aperture: handleDiameter,
        length: handleLength,
      },
      {
        id: "tip",
        at: { part: null, facing: { out: { x: 0, y: -1, z: 0 } } },
        radius,
      },
    ]),
    physics: { mass: size("mass"), material: "composite", acoustic: "metal" },
  };
}
