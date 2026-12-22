import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeJewelrySmall } from "../../models/props/equipment/AutoMovieArchetypeJewelrySmall";
import { wornScale } from "../worn-shared/wornScale";
import { wornSize } from "../worn-shared/wornSize";
import { wornSub } from "../worn-shared/wornSub";
import { JEWELRY_LIMITS } from "./JEWELRY_LIMITS";
import { JEWELRY_UNITS } from "./JEWELRY_UNITS";

/** Two prongs lying flat with an ornament on their back ends. */
export function createDecorativeHairpin(
  params: AutoMovieArchetypeJewelrySmall.IHairpinParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeJewelrySmall.Affordance,
  AutoMovieArchetypeJewelrySmall.Dimension
> {
  const { kind: _kind, location, id, ...fixed } = params;
  const length = wornSize("length");
  const wire = wornSize("wire");
  const ornamentDiameter = wornSize("ornamentDiameter");
  const tube = wornScale(0.5, wire);
  const ornament = wornScale(0.5, ornamentDiameter);
  const lift = ornament;
  const spread = wornScale(0.25, ornamentDiameter);
  const prong = (side: "left" | "right", sign: 1 | -1) =>
    ({
      id: `${side}Prong`,
      shape: {
        type: "strut",
        radius: tube,
        round: true,
        from: { part: null, offset: { x: wornScale(sign, spread), y: lift } },
        to: { part: null, offset: { x: wornScale(sign, spread), y: lift, z: length } },
      },
      color: "#d4af37",
      surface: "steel",
    }) as const;
  return {
    type: "model",
    location,
    id: id ?? "decorativeHairpin",
    name: "decorative hairpin",
    draw: {
      family: "jewelrySmall",
      units: JEWELRY_UNITS,
      seed,
      fixed,
      choices: {
        kind: { value: "decorativeHairpin", options: JEWELRY_LIMITS },
      },
      constraints: [
        {
          terms: { ornamentDiameter: 0.5, wire: -2 },
          minimum: 0,
          reason: "The two prongs lie apart behind the ornament.",
        },
      ],
    },
    parts: [
      prong("left", 1),
      prong("right", -1),
      {
        id: "ornament",
        shape: {
          type: "ellipsoid",
          radii: { x: ornament, y: ornament, z: ornament },
          latitudes: 6,
          longitudes: 12,
        },
        color: "#b14b6c",
        surface: "glass",
      },
    ],
    connections: [
      { parent: { part: null, offset: { y: lift } }, child: { part: "ornament" } },
    ],
    stands: true,
    sites: [
      {
        id: "wearHair",
        kind: "socket",
        at: {
          part: null,
          offset: { y: wornSub(lift, tube), z: wornScale(0.5, length) },
          facing: { out: { x: 0, y: -1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
      },
      {
        id: "pinchGrip",
        kind: "handle",
        symmetry: "round",
        at: {
          part: "ornament",
          axes: "model",
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
        grip: "precision",
        aperture: ornamentDiameter,
      },
    ],
    physics: { mass: wornSize("mass"), material: "steel" },
  };
}
