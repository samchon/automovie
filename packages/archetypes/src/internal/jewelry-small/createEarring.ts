import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeJewelrySmall } from "../../models/props/equipment/AutoMovieArchetypeJewelrySmall";
import { wornAdd } from "../worn-shared/wornAdd";
import { wornScale } from "../worn-shared/wornScale";
import { wornSize } from "../worn-shared/wornSize";
import { wornSub } from "../worn-shared/wornSub";
import { JEWELRY_LIMITS } from "./JEWELRY_LIMITS";
import { JEWELRY_UNITS } from "./JEWELRY_UNITS";

/** A hoop with a stone on a drop, standing on the stone. */
export function createEarring(
  params: AutoMovieArchetypeJewelrySmall.IEarringParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeJewelrySmall.Affordance,
  AutoMovieArchetypeJewelrySmall.Dimension
> {
  const { kind: _kind, location, id, side, ...fixed } = params;
  const hoopDiameter = wornSize("hoopDiameter");
  const dropLength = wornSize("dropLength");
  const stoneDiameter = wornSize("stoneDiameter");
  const wire = wornSize("wire");
  const tube = wornScale(0.5, wire);
  const stone = wornScale(0.5, stoneDiameter);
  const hoop = wornSub(wornScale(0.5, hoopDiameter), tube);
  const stoneTop = stoneDiameter;
  const hoopCenter = wornAdd(wornAdd(stoneTop, dropLength), wornScale(0.5, hoopDiameter));
  return {
    type: "model",
    location,
    id: id ?? "earring",
    name: "earring",
    draw: {
      family: "jewelrySmall",
      units: JEWELRY_UNITS,
      seed,
      fixed,
      choices: { kind: { value: "earring", options: JEWELRY_LIMITS } },
      constraints: [
        {
          terms: { hoopDiameter: 1, wire: -3 },
          minimum: 0,
          reason: "A hoop has an opening inside its wire.",
        },
      ],
    },
    parts: [
      {
        id: "stone",
        shape: {
          type: "ellipsoid",
          radii: { x: stone, y: stone, z: stone },
          latitudes: 6,
          longitudes: 12,
        },
        color: "#9fd3e8",
        surface: "glass",
      },
      {
        id: "drop",
        shape: {
          type: "strut",
          radius: tube,
          from: { part: null, offset: { y: stoneTop } },
          to: { part: null, offset: { y: wornAdd(stoneTop, dropLength) } },
        },
        color: "#d4af37",
        surface: "steel",
      },
      {
        id: "hoop",
        shape: { type: "torus", radius: hoop, tube, round: true },
        color: "#d4af37",
        surface: "steel",
      },
    ],
    connections: [
      { parent: { part: null, offset: { y: stone } }, child: { part: "stone" } },
      {
        parent: { part: null, offset: { y: hoopCenter }, turn: { x: 90 } },
        child: { part: "hoop" },
      },
    ],
    stands: true,
    sites: [
      {
        id: side === "left" ? "wearLobeLeft" : "wearLobeRight",
        kind: "socket",
        at: {
          part: null,
          offset: { y: wornAdd(hoopCenter, hoop) },
          facing: { out: { x: 0, y: -1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
      },
      {
        id: "pinchGrip",
        kind: "handle",
        symmetry: "round",
        at: {
          part: "stone",
          axes: "model",
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 1, y: 0, z: 0 } },
        },
        grip: "precision",
        aperture: stoneDiameter,
      },
    ],
    physics: { mass: wornSize("mass"), material: "steel" },
  };
}
