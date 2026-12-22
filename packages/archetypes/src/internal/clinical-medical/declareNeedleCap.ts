import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeClinicalMedical } from "../../models/props/equipment/AutoMovieArchetypeClinicalMedical";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { placeAt } from "../device-parts/placeAt";
import { roundPart } from "../device-parts/roundPart";

type Dimension = AutoMovieArchetypeClinicalMedical.Dimension;

const COLOR = "#e27a2c";

/** Turns a round part's own `+Y` to the model's `+X`. */
const ALONG = { z: -90 } as const;

/** A syringe's hollow needle cap lying along `+X`, open toward `-X`. */
export function declareNeedleCap(
  params: AutoMovieArchetypeClinicalMedical.IParams,
  draw: IAutoMovieModelDraw<Dimension>,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeClinicalMedical.Affordance,
  Dimension
> {
  const barrel = scaled(0.5, quantity<Dimension>("barrelDiameter"));
  const capLength = quantity<Dimension>("capLength");
  const radius = scaled(0.45, barrel);
  const end = scaled(0.1, barrel);
  const half = scaled(0.5, capLength);
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "needleCap",
    name: "needle cap",
    draw,
    stands: true,
    parts: [
      roundPart(
        "wall",
        radius,
        difference(capLength, end),
        COLOR,
        scaled(0.34, barrel),
      ),
      roundPart("end", radius, end, COLOR),
    ],
    connections: [
      placeAt("wall", { x: scaled(-1, half) }, undefined, ALONG),
      placeAt("end", { x: difference(half, end) }, undefined, ALONG),
    ],
    sites: [
      {
        id: "grip",
        kind: "handle",
        symmetry: "round",
        at: {
          part: "wall",
          axes: "model",
          align: { y: "center" },
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
        grip: "precision",
        aperture: scaled(2, radius),
        length: capLength,
      },
      {
        id: "seat",
        kind: "socket",
        at: {
          part: "wall",
          axes: "model",
          align: { y: "min" },
          facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
      },
    ],
    physics: { mass: quantity<Dimension>("mass"), material: "plastic" },
  };
}
