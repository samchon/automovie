import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeFireTorch } from "../../models/props/equipment/AutoMovieArchetypeFireTorch";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { touching } from "../contact-surfaces/touching";
import { LIGHT_COLORS } from "./LIGHT_COLORS";
import { drawLight } from "./drawLight";

type Dimension = AutoMovieArchetypeFireTorch.Dimension;
type Bind = IAutoMovieModelDeclaration.IBind<number, Dimension>;

/** A period torch standing upright, its wick head mounted above the gripped shaft. */
export function createFireTorchArchetype(
  params: AutoMovieArchetypeFireTorch.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<AutoMovieArchetypeFireTorch.Affordance, Dimension> {
  const length: Bind = quantity("length");
  const diameter: Bind = quantity("diameter");
  const held: Bind = difference(length, quantity("headLength"));
  const colors: Readonly<Record<AutoMovieArchetypeFireTorch.Colored, string>> =
    { ...LIGHT_COLORS.fireTorch, ...params.colors };
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "light",
    name: "fire torch",
    draw: drawLight(
      "fireTorch",
      // A head whose author states no length is as tall as it is wide.
      { ...params, headLength: params.headLength ?? params.headDiameter },
      seed,
    ),
    parts: [
      {
        id: "shaft",
        shape: {
          type: "strut",
          radius: scaled(0.5, diameter),
          from: { part: null },
          to: { part: null, offset: { y: held } },
        },
        color: colors.shaft,
      },
      {
        id: "head",
        shape: {
          type: "strut",
          radius: scaled(0.5, quantity("headDiameter")),
          from: { part: "shaft", align: { y: "max" } },
          to: { part: null, offset: { y: length } },
        },
        color: colors.head,
      },
    ],
    sites: touching([
      {
        id: "grip",
        kind: "handle",
        symmetry: "round",
        at: {
          part: "shaft",
          facing: { out: { x: 0, y: 0, z: -1 }, along: { x: 0, y: 1, z: 0 } },
        },
        grip: "power",
        aperture: diameter,
        length: held,
      },
      {
        id: "light",
        kind: "socket",
        direction: "along",
        at: { part: "head", align: { y: "max" } },
      },
    ]),
    physics: { mass: quantity("mass"), material: "composite", acoustic: "wood" },
  };
}
