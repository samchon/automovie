import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeClinicalMedical } from "../../models/props/equipment/AutoMovieArchetypeClinicalMedical";
import { placeAt } from "../device-parts/placeAt";
import { roundPart } from "../device-parts/roundPart";
import { mul, sub } from "../hobby-geometry/hobbyGeometry";

type Dimension = AutoMovieArchetypeClinicalMedical.Dimension;

/**
 * A stethoscope laid flat, its chestpiece at `+Z` and its two ear tubes
 * spreading toward `-Z`.
 */
export function declareStethoscope(
  params: AutoMovieArchetypeClinicalMedical.IParams,
  draw: IAutoMovieModelDraw<Dimension>,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeClinicalMedical.Affordance,
  Dimension
> {
  const chestDiameter = { dimension: "chestDiameter" } as const;
  const chestThickness = { dimension: "chestThickness" } as const;
  const tubeDiameter = { dimension: "tubeDiameter" } as const;
  const stemLength = { dimension: "stemLength" } as const;
  const armLength = { dimension: "armLength" } as const;
  const earSpread = { dimension: "earSpread" } as const;
  const earDiameter = { dimension: "earDiameter" } as const;
  const mass = { dimension: "mass" } as const;
  const radius = mul(0.5, tubeDiameter);
  const earZ = sub(0, armLength);
  const ears = [
    { id: "leftEarpiece", arm: "leftArm", x: mul(0.5, earSpread) },
    { id: "rightEarpiece", arm: "rightArm", x: mul(-0.5, earSpread) },
  ] as const;
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "stethoscope",
    name: "stethoscope",
    draw,
    stands: true,
    parts: [
      roundPart("chest", mul(0.5, chestDiameter), chestThickness, "#b9bcc2"),
      {
        id: "stem",
        shape: {
          type: "strut",
          radius,
          from: { part: null, offset: { y: radius } },
          to: { part: null, offset: { y: radius, z: stemLength } },
          round: true,
        },
        color: "#1c1c1f",
      },
      ...ears.flatMap(({ id, arm, x }) => [
        {
          id: arm,
          shape: {
            type: "strut" as const,
            radius,
            from: { part: null, offset: { y: radius } },
            to: { part: null, offset: { x, y: radius, z: earZ } },
            round: true,
          },
          color: "#1c1c1f",
        },
        {
          id,
          shape: { type: "sphere" as const, radius: mul<Dimension>(0.5, earDiameter) },
          color: "#33363b",
        },
      ]),
    ],
    connections: [
      placeAt("chest", { z: stemLength }, { y: "min" }),
      ...ears.map(({ id, x }) =>
        placeAt<Dimension>(id, { x, y: mul(0.5, earDiameter), z: earZ }),
      ),
    ],
    sites: [
      {
        id: "chestpiece",
        kind: "surface",
        direction: "normal",
        at: {
          part: "chest",
          align: { y: "min" },
          facing: { out: { x: 0, y: -1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
        width: chestDiameter,
        depth: chestDiameter,
      },
      ...ears.map(({ id }) => ({
        id,
        kind: "socket" as const,
        direction: "along" as const,
        at: {
          part: id,
          facing: { out: { x: 0, y: 0, z: -1 }, along: { x: 1, y: 0, z: 0 } },
        },
      })),
      {
        id: "neckDrape",
        kind: "bar",
        symmetry: "none",
        at: {
          part: "stem",
          align: { z: "min" },
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
        grip: "precision",
        aperture: tubeDiameter,
        length: earSpread,
      },
    ],
    physics: { mass, material: "composite", acoustic: "metal" },
  };
}
