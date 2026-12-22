import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeClinicalMedical } from "../../models/props/equipment/AutoMovieArchetypeClinicalMedical";
import { boxPart } from "../device-parts/boxPart";
import { placeAt } from "../device-parts/placeAt";
import { roundPart } from "../device-parts/roundPart";
import { mul, sub } from "../hobby-geometry/hobbyGeometry";

type Dimension = AutoMovieArchetypeClinicalMedical.Dimension;

/** A digital thermometer lying along `+X` with its metal probe at that end. */
export function declareMedicalThermometer(
  params: AutoMovieArchetypeClinicalMedical.IParams,
  draw: IAutoMovieModelDraw<Dimension>,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeClinicalMedical.Affordance,
  Dimension
> {
  const length = { dimension: "length" } as const;
  const width = { dimension: "width" } as const;
  const thickness = { dimension: "thickness" } as const;
  const probeLength = { dimension: "probeLength" } as const;
  const probeDiameter = { dimension: "probeDiameter" } as const;
  const buttonSize = { dimension: "buttonSize" } as const;
  const travel = { dimension: "travel" } as const;
  const mass = { dimension: "mass" } as const;
  const front = mul(0.5, length);
  const film = mul(0.1, thickness);
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "medicalThermometer",
    name: "medical thermometer",
    draw,
    stands: true,
    parts: [
      boxPart("body", length, thickness, width, "#e8e9ec"),
      roundPart("probe", mul(0.5, probeDiameter), probeLength, "#b9bcc2"),
      boxPart("screen", mul(0.3, length), film, mul(0.7, width), "#9fb8a8"),
      boxPart("key", buttonSize, mul(2, travel), buttonSize, "#2f6fb0"),
    ],
    connections: [
      placeAt("body", {}, { y: "min" }),
      placeAt("probe", { x: front, y: mul(0.5, thickness) }, undefined, { z: -90 }),
      placeAt("screen", { x: mul(0.1, length), y: thickness }, { y: "min" }),
      placeAt("key", { x: mul(-0.25, length), y: sub(thickness, travel) }, { y: "min" }),
    ],
    joints: [
      {
        id: "button",
        kind: "button",
        at: {
          part: "key",
          align: { y: "max" },
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
        travel,
        carries: ["key"],
        rides: null,
      },
    ],
    sites: [
      {
        id: "grip",
        kind: "handle",
        symmetry: "none",
        at: {
          part: "body",
          offset: { x: mul(-0.2, length) },
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
        grip: "precision",
        aperture: width,
        length: mul(0.3, length),
      },
      {
        id: "probeTip",
        kind: "socket",
        direction: "along",
        at: {
          part: "probe",
          axes: "model",
          align: { y: "max" },
          facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
      },
      {
        id: "display",
        kind: "surface",
        direction: "normal",
        at: {
          part: "screen",
          align: { y: "max" },
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
        width: mul(0.3, length),
        depth: mul(0.7, width),
      },
    ],
    physics: { mass, material: "plastic" },
  };
}
