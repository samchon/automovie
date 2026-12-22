import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypePresentationTools } from "../../models/props/instrument/AutoMovieArchetypePresentationTools";
import { placeAt } from "../device-parts/placeAt";
import { roundPart } from "../device-parts/roundPart";
import { mul, sub } from "../hobby-geometry/hobbyGeometry";

type Dimension = AutoMovieArchetypePresentationTools.Dimension;

/**
 * A pen laser lying along `+X`, emitting from that end, with a thumb button on
 * top that presses down.
 */
export function declareLaserPointer(
  params: AutoMovieArchetypePresentationTools.IParams,
  draw: IAutoMovieModelDraw<Dimension>,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypePresentationTools.Affordance,
  Dimension
> {
  const length = { dimension: "length" } as const;
  const diameter = { dimension: "diameter" } as const;
  const buttonDiameter = { dimension: "buttonDiameter" } as const;
  const buttonTravel = { dimension: "buttonTravel" } as const;
  const mass = { dimension: "mass" } as const;
  const radius = mul(0.5, diameter);
  const front = mul(0.5, length);
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "laserPointer",
    name: "laser pointer",
    draw,
    stands: true,
    parts: [
      roundPart("body", radius, length, "#2a2c31"),
      roundPart("lens", mul(0.35, diameter), mul(0.1, diameter), "#8b1a1a"),
      roundPart("thumbKey", mul(0.5, buttonDiameter), mul(2, buttonTravel), "#c9ccd0"),
    ],
    connections: [
      placeAt("body", { x: sub(0, front) }, undefined, { z: -90 }),
      placeAt("lens", { x: front }, undefined, { z: -90 }),
      placeAt("thumbKey", { x: mul(0.25, length), y: sub(radius, buttonTravel) }),
    ],
    joints: [
      {
        id: "thumbButton",
        kind: "button",
        at: {
          part: "thumbKey",
          align: { y: "max" },
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
        travel: buttonTravel,
        carries: ["thumbKey"],
        rides: null,
      },
    ],
    sites: [
      {
        id: "grip",
        kind: "handle",
        symmetry: "round",
        at: {
          part: "body",
          axes: "model",
          align: { y: "center" },
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
        grip: "precision",
        aperture: diameter,
        length: mul(0.5, length),
      },
      {
        id: "emitterAxis",
        kind: "socket",
        direction: "along",
        at: {
          part: "lens",
          axes: "model",
          align: { y: "max" },
          facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
      },
    ],
    physics: { mass, material: "aluminium" },
  };
}
