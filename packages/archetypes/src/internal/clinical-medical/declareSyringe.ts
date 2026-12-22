import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeClinicalMedical } from "../../models/props/equipment/AutoMovieArchetypeClinicalMedical";
import { placeAt } from "../device-parts/placeAt";
import { roundPart } from "../device-parts/roundPart";
import { add, mul, sub } from "../hobby-geometry/hobbyGeometry";

type Dimension = AutoMovieArchetypeClinicalMedical.Dimension;

/**
 * A syringe lying along `+X` with its needle at that end under a pull-off cap,
 * the plunger drawing back toward `-X`.
 */
export function declareSyringe(
  params: AutoMovieArchetypeClinicalMedical.IParams,
  draw: IAutoMovieModelDraw<Dimension>,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeClinicalMedical.Affordance,
  Dimension
> {
  const barrelLength = { dimension: "barrelLength" } as const;
  const barrelDiameter = { dimension: "barrelDiameter" } as const;
  const flangeDiameter = { dimension: "flangeDiameter" } as const;
  const needleLength = { dimension: "needleLength" } as const;
  const needleDiameter = { dimension: "needleDiameter" } as const;
  const capLength = { dimension: "capLength" } as const;
  const stroke = { dimension: "stroke" } as const;
  const mass = { dimension: "mass" } as const;
  const radius = mul(0.5, barrelDiameter);
  const front = mul(0.5, barrelLength);
  const back = mul(-0.5, barrelLength);
  const plate = mul(0.15, barrelDiameter);
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "syringe",
    name: "syringe",
    draw,
    stands: true,
    parts: [
      roundPart("barrel", radius, barrelLength, "#dfe8ee", mul(0.85, radius)),
      roundPart("flange", mul(0.5, flangeDiameter), plate, "#dfe8ee", mul(0.85, radius)),
      roundPart("needle", mul(0.5, needleDiameter), needleLength, "#b9bcc2"),
      roundPart("needleCap", mul(0.4, radius), capLength, "#e27a2c", mul(0.5, needleDiameter)),
      roundPart("rod", mul(0.3, radius), barrelLength, "#c9ccd0"),
      roundPart("seal", mul(0.85, radius), plate, "#2b2b2e"),
      roundPart("thumbRest", mul(0.5, flangeDiameter), plate, "#c9ccd0"),
    ],
    connections: [
      placeAt("barrel", { x: back }, undefined, { z: -90 }),
      placeAt("flange", { x: sub(back, plate) }, undefined, { z: -90 }),
      placeAt("needle", { x: front }, undefined, { z: -90 }),
      placeAt("needleCap", { x: front }, undefined, { z: -90 }),
      // The plunger rests pushed home, its seal at the needle end.
      placeAt("seal", { x: sub(front, plate) }, undefined, { z: -90 }),
      placeAt("rod", { x: sub(sub(front, plate), barrelLength) }, undefined, { z: -90 }),
      placeAt("thumbRest", { x: sub(sub(front, mul(2, plate)), barrelLength) }, undefined, { z: -90 }),
    ],
    joints: [
      {
        id: "plunger",
        kind: "slider",
        at: {
          part: "thumbRest",
          axes: "model",
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: -1, y: 0, z: 0 } },
        },
        travel: stroke,
        carries: ["rod", "seal", "thumbRest"],
        rides: null,
      },
      {
        id: "cap",
        kind: "slider",
        at: {
          part: "needleCap",
          axes: "model",
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
        travel: capLength,
        carries: ["needleCap"],
        rides: null,
      },
    ],
    sites: [
      {
        id: "barrelGrip",
        kind: "handle",
        symmetry: "round",
        at: {
          part: "barrel",
          axes: "model",
          align: { y: "center" },
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
        grip: "precision",
        aperture: barrelDiameter,
        length: barrelLength,
      },
      {
        id: "flange",
        kind: "handle",
        symmetry: "none",
        at: {
          part: "flange",
          axes: "model",
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        grip: "precision",
        aperture: plate,
        length: flangeDiameter,
      },
      {
        id: "needleTip",
        kind: "socket",
        direction: "along",
        at: {
          part: "needle",
          axes: "model",
          align: { y: "max" },
          facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
      },
      {
        id: "capGrip",
        kind: "handle",
        symmetry: "round",
        at: {
          part: "needleCap",
          axes: "model",
          align: { y: "center" },
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
        grip: "precision",
        aperture: mul(0.8, radius),
        length: add(capLength, plate),
      },
    ],
    physics: { mass, material: "plastic" },
  };
}
