import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeProductionGear } from "../../models/props/instrument/AutoMovieArchetypeProductionGear";
import { placeAt } from "../device-parts/placeAt";
import { roundPart } from "../device-parts/roundPart";
import { add, mul, sub } from "../hobby-geometry/hobbyGeometry";

type Dimension = AutoMovieArchetypeProductionGear.Dimension;

/**
 * A boom pole lying along `+X` with two hand sleeves, its inner tube and
 * microphone drawing out toward `+X`.
 */
export function declareBoomPole(
  params: AutoMovieArchetypeProductionGear.IParams,
  draw: IAutoMovieModelDraw<Dimension>,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeProductionGear.Affordance,
  Dimension
> {
  const diameter = { dimension: "diameter" } as const;
  const outerLength = { dimension: "outerLength" } as const;
  const innerDiameter = { dimension: "innerDiameter" } as const;
  const innerLength = { dimension: "innerLength" } as const;
  const extension = { dimension: "extension" } as const;
  const micDiameter = { dimension: "micDiameter" } as const;
  const micLength = { dimension: "micLength" } as const;
  const mass = { dimension: "mass" } as const;
  const front = mul(0.5, outerLength);
  const innerEnd = add(front, micDiameter);
  const sleeveLength = mul(0.15, outerLength);
  const sleeveRadius = mul(0.7, diameter);
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "boomPole",
    name: "boom pole",
    draw,
    stands: true,
    parts: [
      roundPart("outerTube", mul(0.5, diameter), outerLength, "#2a2c31", mul(0.5, innerDiameter)),
      roundPart("lowerSleeve", sleeveRadius, sleeveLength, "#151517", mul(0.5, diameter)),
      roundPart("upperSleeve", sleeveRadius, sleeveLength, "#151517", mul(0.5, diameter)),
      roundPart("innerTube", mul(0.5, innerDiameter), innerLength, "#8a8f96"),
      roundPart("capsule", mul(0.5, micDiameter), micLength, "#3a3d42"),
    ],
    connections: [
      placeAt("outerTube", { x: sub(0, front) }, undefined, { z: -90 }),
      placeAt("lowerSleeve", { x: sub(0, front) }, undefined, { z: -90 }),
      placeAt("upperSleeve", { x: sub(mul(0.25, outerLength), sleeveLength) }, undefined, { z: -90 }),
      placeAt("innerTube", { x: sub(innerEnd, innerLength) }, undefined, { z: -90 }),
      placeAt("capsule", { x: innerEnd }, undefined, { z: -90 }),
    ],
    joints: [
      {
        id: "extension",
        kind: "slider",
        at: {
          part: "innerTube",
          axes: "model",
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
        travel: extension,
        carries: ["innerTube", "capsule"],
        rides: null,
      },
    ],
    sites: [
      {
        id: "lowerGrip",
        kind: "handle",
        symmetry: "round",
        at: {
          part: "lowerSleeve",
          axes: "model",
          align: { y: "center" },
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
        grip: "power",
        aperture: mul(2, sleeveRadius),
        length: sleeveLength,
      },
      {
        id: "upperGrip",
        kind: "handle",
        symmetry: "round",
        at: {
          part: "upperSleeve",
          axes: "model",
          align: { y: "center" },
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
        grip: "power",
        aperture: mul(2, sleeveRadius),
        length: sleeveLength,
      },
      {
        id: "micCapsule",
        kind: "socket",
        direction: "along",
        at: {
          part: "capsule",
          axes: "model",
          align: { y: "max" },
          facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
      },
    ],
    physics: { mass, material: "aluminium" },
  };
}
