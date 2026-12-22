import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeHairClip } from "../../models/props/equipment/AutoMovieArchetypeHairClip";
import { wornScale } from "../worn-shared/wornScale";
import { wornSize } from "../worn-shared/wornSize";
import { HAIR_CLIP_LIMITS } from "./HAIR_CLIP_LIMITS";
import { HAIR_CLIP_UNITS } from "./HAIR_CLIP_UNITS";

/** A C arch standing on its two tips. */
export function createHeadband(
  params: AutoMovieArchetypeHairClip.IHeadbandParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeHairClip.Affordance,
  AutoMovieArchetypeHairClip.Dimension
> {
  const { kind: _kind, location, id, ...fixed } = params;
  const width = wornSize("width");
  const height = wornSize("height");
  const thickness = wornSize("thickness");
  const tube = wornScale(0.5, thickness);
  const east = wornScale(0.5, width);
  const tip = (
    side: "leftTip" | "rightTip",
    sign: 1 | -1,
  ) =>
    ({
      id: side,
      kind: "handle",
      symmetry: "half",
      at: {
        part: null,
        offset: { x: wornScale(sign, east), y: tube },
        facing: { out: { x: sign, y: 0, z: 0 }, along: { x: 0, y: 1, z: 0 } },
      },
      grip: "precision",
      aperture: thickness,
    }) as const;
  return {
    type: "model",
    location,
    id: id ?? "headband",
    name: "headband",
    draw: {
      family: "hairClip",
      units: HAIR_CLIP_UNITS,
      seed,
      fixed,
      choices: { kind: { value: "headband", options: HAIR_CLIP_LIMITS } },
    },
    parts: [
      {
        id: "arch",
        shape: {
          type: "path",
          radius: tube,
          round: true,
          points: [
            {
              center: { x: 0, y: tube },
              radii: { x: east, y: height },
              from: 0,
              to: 180,
              segments: 24,
            },
          ],
        },
        color: "#2b2620",
        surface: "plastic",
      },
    ],
    sites: [
      tip("leftTip", 1),
      tip("rightTip", -1),
      {
        id: "crownWear",
        kind: "socket",
        at: {
          part: null,
          offset: { y: height },
          facing: { out: { x: 0, y: -1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
      },
    ],
    physics: { mass: wornSize("mass"), material: "plastic" },
  };
}
