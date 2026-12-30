import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeClinicalMedical } from "../../models/props/equipment/AutoMovieArchetypeClinicalMedical";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { touching } from "../contact-surfaces/touching";
import { placeAt } from "../device-parts/placeAt";
import { roundPart } from "../device-parts/roundPart";
import { CLINICAL_BUILDS } from "./CLINICAL_BUILDS";
import { CLINICAL_COLORS } from "./CLINICAL_COLORS";

type Dimension = AutoMovieArchetypeClinicalMedical.Dimension;

/** Turns a round part's own `+Y` to the model's `+X`. */
const ALONG = { z: -90 } as const;

/** A syringe's hollow needle cap lying along `+X`, open toward `-X`. */
export function declareNeedleCap(
  params: AutoMovieArchetypeClinicalMedical.INeedleCapParams,
  draw: IAutoMovieModelDraw<Dimension>,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeClinicalMedical.Affordance,
  Dimension
> {
  const build = { ...CLINICAL_BUILDS.needleCap, ...params.build };
  const colors = { ...CLINICAL_COLORS.needleCap, ...params.colors };
  const diameter = quantity<Dimension>("barrelDiameter");
  const barrel = scaled(0.5, diameter);
  const capLength = quantity<Dimension>("capLength");
  const radius = scaled(build.width, barrel);
  const end = scaled(build.end, diameter);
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
        colors.cap,
        scaled(build.bore, barrel),
      ),
      roundPart("end", radius, end, colors.cap),
    ],
    connections: [
      placeAt("wall", { x: scaled(-1, half) }, undefined, ALONG),
      placeAt("end", { x: difference(half, end) }, undefined, ALONG),
    ],
    sites: touching([
      {
        id: "grip",
        symmetry: "round",
        at: {
          part: "wall",
          axes: "model",
          align: { y: "center" },
          // This span covers the closed end as well as the open wall.
          offset: { x: scaled(0.5, end) },
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
        aperture: scaled(2, radius),
        length: capLength,
      },
      {
        id: "seat",
        surface: { type: "point" },
        at: {
          part: "wall",
          axes: "model",
          align: { y: "min" },
          facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
      },
    ]),
    physics: { mass: quantity<Dimension>("mass"), material: "plastic" },
  };
}
