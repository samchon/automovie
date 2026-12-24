import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeClinicalMedical } from "../../models/props/equipment/AutoMovieArchetypeClinicalMedical";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";
import { boxPart } from "../device-parts/boxPart";
import { placeAt } from "../device-parts/placeAt";
import { roundPart } from "../device-parts/roundPart";
import { CLINICAL_BUILDS } from "./CLINICAL_BUILDS";

type Dimension = AutoMovieArchetypeClinicalMedical.Dimension;

/**
 * A bandage roll with its open core along `X`, lying on its own tail, which
 * runs out from under it to `+Z`.
 */
export function declareBandageRoll(
  params: AutoMovieArchetypeClinicalMedical.IBandageParams,
  draw: IAutoMovieModelDraw<Dimension>,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeClinicalMedical.Affordance,
  Dimension
> {
  const build = { ...CLINICAL_BUILDS.bandageRoll, ...params.build };
  const diameter = quantity<Dimension>("diameter");
  const width = quantity<Dimension>("width");
  const tailThickness = quantity<Dimension>("tailThickness");
  const radius = scaled(0.5, diameter);
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "bandageRoll",
    name: "bandage roll",
    draw,
    stands: true,
    parts: [
      roundPart(
        "roll",
        radius,
        width,
        build.color,
        scaled(0.5, quantity<Dimension>("coreDiameter")),
      ),
      // @todo No cloth winds off a roll. Once one can, one strip of cloth replaces
      // the solid roll and this stiff end.
      boxPart(
        "tail",
        width,
        tailThickness,
        quantity<Dimension>("tailLength"),
        build.color,
      ),
    ],
    connections: [
      placeAt(
        "roll",
        { x: scaled(-0.5, width), y: sum(tailThickness, radius) },
        undefined,
        { z: -90 },
      ),
      placeAt("tail", { z: scaled(-build.under, diameter) }, { y: "min", z: "min" }),
    ],
    sites: touching([
      {
        id: "rollCore",
        kind: "handle",
        symmetry: "round",
        at: {
          part: "roll",
          axes: "model",
          align: { y: "center" },
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
        grip: "precision",
        aperture: diameter,
        length: width,
      },
      {
        id: "tailEnd",
        kind: "handle",
        symmetry: "none",
        at: {
          part: "tail",
          align: { z: "max" },
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
        grip: "precision",
        aperture: tailThickness,
        length: width,
      },
    ]),
    physics: { mass: quantity<Dimension>("mass"), material: "fabric" },
  };
}
