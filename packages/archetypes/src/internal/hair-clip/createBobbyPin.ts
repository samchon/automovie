import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeHairClip } from "../../models/props/equipment/AutoMovieArchetypeHairClip";
import { wornScale } from "../worn-shared/wornScale";
import { wornSize } from "../worn-shared/wornSize";
import { HAIR_CLIP_LIMITS } from "./HAIR_CLIP_LIMITS";
import { HAIR_CLIP_UNITS } from "./HAIR_CLIP_UNITS";

/** A bent wire lying flat, its bend at Z zero and its two prongs along `+Z`. */
export function createBobbyPin(
  params: AutoMovieArchetypeHairClip.IBobbyParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeHairClip.Affordance,
  AutoMovieArchetypeHairClip.Dimension
> {
  const { kind: _kind, location, id, ...fixed } = params;
  const width = wornSize("width");
  const length = wornSize("length");
  const thickness = wornSize("thickness");
  const tube = wornScale(0.5, thickness);
  const east = wornScale(0.5, width);
  const west = wornScale(-0.5, width);
  return {
    type: "model",
    location,
    id: id ?? "bobbyPin",
    name: "bobby pin",
    draw: {
      family: "hairClip",
      units: HAIR_CLIP_UNITS,
      seed,
      fixed,
      choices: { kind: { value: "bobbyPin", options: HAIR_CLIP_LIMITS } },
      constraints: [
        {
          terms: { length: 1, width: -1 },
          minimum: 0,
          reason: "A pin is longer than its bend is wide.",
        },
      ],
    },
    parts: [
      {
        id: "wire",
        shape: {
          type: "path",
          radius: tube,
          round: true,
          points: [
            { x: east, y: tube, z: length },
            { x: east, y: tube, z: wornScale(0.5, width) },
            { x: 0, y: tube, z: 0 },
            { x: west, y: tube, z: wornScale(0.5, width) },
            { x: west, y: tube, z: length },
          ],
        },
        color: "#2b2620",
        surface: "steel",
      },
    ],
    sites: [
      {
        id: "grip",
        kind: "handle",
        symmetry: "half",
        at: {
          part: null,
          offset: { y: tube, z: wornScale(0.25, width) },
          facing: { out: { x: 0, y: 0, z: -1 }, along: { x: 1, y: 0, z: 0 } },
        },
        grip: "precision",
        aperture: thickness,
        length: width,
      },
      {
        id: "tip",
        kind: "socket",
        at: {
          part: null,
          offset: { y: tube, z: length },
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 1, y: 0, z: 0 } },
        },
      },
    ],
    physics: { mass: wornSize("mass"), material: "steel" },
  };
}
