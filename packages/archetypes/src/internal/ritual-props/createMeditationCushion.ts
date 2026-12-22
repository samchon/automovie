import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeRitualProps } from "../../models/props/household/AutoMovieArchetypeRitualProps";
import { mul } from "../hobby-geometry/hobbyGeometry";
import { RITUAL_PROPS_BANDS } from "./RITUAL_PROPS_BANDS";
import { RITUAL_PROPS_OPTIONS } from "./RITUAL_PROPS_OPTIONS";
import { RITUAL_PROPS_UNITS } from "./RITUAL_PROPS_UNITS";

type Affordance = AutoMovieArchetypeRitualProps.Affordance;
type Dimension = AutoMovieArchetypeRitualProps.Dimension;

/** The flat faces' radius as a share of the widest radius. */
const FACE: number = 0.8;

/** A round zafu with rounded sides and a piped seam round each face. */
export function createMeditationCushion(
  params: AutoMovieArchetypeRitualProps.IMeditationCushionParams,
  seed?: number,
): IAutoMovieModelDeclaration<Affordance, Dimension> {
  const { kind: _kind, location, id, ...fixed } = params;
  const diameter = { dimension: "diameter" } as const;
  const height = { dimension: "height" } as const;
  const mass = { dimension: "mass" } as const;
  const radius = mul(0.5, diameter);
  const faceRadius = mul(FACE, radius);
  const piping = mul(0.015, height);
  const seam = (name: string) => ({
    id: name,
    shape: {
      type: "torus" as const,
      radius: faceRadius,
      tube: piping,
      segments: 32,
    },
    color: "#4a1f33",
  });

  return {
    type: "model",
    location,
    id: id ?? "meditationCushion",
    name: "meditation cushion",
    draw: {
      family: "ritualProps",
      units: RITUAL_PROPS_UNITS,
      seed,
      fixed,
      bands: RITUAL_PROPS_BANDS.meditationCushion,
      choices: {
        kind: { value: "meditationCushion", options: RITUAL_PROPS_OPTIONS },
      },
    },
    parts: [
      {
        id: "cushion",
        shape: {
          type: "tube",
          segments: 32,
          stations: [
            { y: 0, outer: faceRadius },
            { y: mul(0.22, height), outer: radius },
            { y: mul(0.78, height), outer: radius },
            { y: height, outer: faceRadius },
          ],
        },
        color: "#6d2f4b",
      },
      seam("seamTop"),
      seam("seamBottom"),
    ],
    connections: [
      {
        parent: { part: "cushion", align: { y: "max" } },
        child: { part: "seamTop", align: { y: "center" } },
      },
      {
        parent: { part: "cushion", align: { y: "min" } },
        child: { part: "seamBottom", align: { y: "min" } },
      },
    ],
    sites: [
      {
        id: "seatSurface",
        kind: "seat",
        at: {
          part: "cushion",
          align: { y: "max" },
          offset: { z: faceRadius },
        },
        width: mul(FACE, diameter),
        depth: mul(FACE, diameter),
      },
    ],
    stands: true,
    physics: { mass, material: "fabric" },
  };
}
